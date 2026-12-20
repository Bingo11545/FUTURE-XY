import { pathToFileURL } from 'node:url';
import { TELEGRAM_URL, socialLinkDefaults } from '@futurexy/shared/server';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { ServiceModel } from '../models/Service.js';
import { ProductModel } from '../models/Product.js';
import { OfferModel } from '../models/Offer.js';
import { WebsiteSettingsModel } from '../models/WebsiteSettings.js';
import { ensureSeedAdmin } from '../modules/auth/auth.service.js';
import {
  deprecatedOfferTitles,
  deprecatedProductSlugs,
  deprecatedServiceSlugs,
  offersSeed,
  productsSeed,
  servicesSeed,
  settingsSeed,
} from './seedData.js';

/**
 * Safe to run repeatedly: records are matched by slug, prices and copy that the
 * owner edited in the dashboard are never overwritten.
 */
export async function seedDatabase({ quiet = true } = {}) {
  const log = (...args) => {
    if (!quiet) console.log(...args);
  };

  const adminResult = await ensureSeedAdmin();
  if (adminResult.created) log(`[seed] admin created: ${env.admin.email}`);

  let createdServices = 0;
  for (const service of servicesSeed) {
    if (await ServiceModel.exists({ slug: service.slug })) continue;
    await ServiceModel.create({ ...service, status: 'published' });
    createdServices += 1;
  }
  if (createdServices > 0) log(`[seed] ${createdServices} services created`);

  // The two legacy social services were replaced by the marketing + boost services.
  let legacyUnpublished = 0;
  for (const slug of deprecatedServiceSlugs) {
    const result = await ServiceModel.updateMany({ slug, status: 'published' }, { status: 'draft' });
    legacyUnpublished += result.modifiedCount;
  }
  if (legacyUnpublished > 0) log(`[seed] ${legacyUnpublished} legacy services unpublished`);

  // Discontinued products are deleted from existing databases so they cannot reappear.
  const removedProducts = await ProductModel.find({ slug: { $in: deprecatedProductSlugs } })
    .select({ _id: 1 })
    .lean();
  const removedProductIds = removedProducts.map((product) => product._id);
  const removedOffers = await OfferModel.deleteMany({
    $or: [
      { product: { $in: removedProductIds } },
      { title: { $in: deprecatedOfferTitles } },
    ],
  });
  if (removedOffers.deletedCount > 0) log(`[seed] ${removedOffers.deletedCount} discontinued offers removed`);
  if (removedProductIds.length > 0) {
    const result = await ProductModel.deleteMany({ _id: { $in: removedProductIds } });
    log(`[seed] ${result.deletedCount} discontinued products removed`);
  }

  let createdProducts = 0;
  for (const product of productsSeed) {
    if (await ProductModel.exists({ slug: product.slug })) continue;
    await ProductModel.create({ ...product, status: 'published' });
    createdProducts += 1;
  }
  if (createdProducts > 0) log(`[seed] ${createdProducts} products created`);

  for (const offer of offersSeed) {
    if (await OfferModel.exists({ title: offer.title })) continue;
    await OfferModel.create(offer);
    log('[seed] promotional offer created');
  }

  const settings = await WebsiteSettingsModel.findOne({ key: 'site' }).lean();
  if (!settings) {
    await WebsiteSettingsModel.create(settingsSeed);
    log('[seed] website settings created');
  } else {
    // Fill in contacts and social links for databases created before they existed.
    const patch = {};
    if (!settings.contact?.telegram) patch['contact.telegram'] = TELEGRAM_URL;
    if (!settings.contact?.whatsapp) patch['contact.whatsapp'] = socialLinkDefaults[1].url;
    if (!settings.social?.telegram) patch['social.telegram'] = TELEGRAM_URL;
    if (!settings.socialLinks?.length) patch.socialLinks = socialLinkDefaults;
    if (Object.keys(patch).length > 0) {
      await WebsiteSettingsModel.updateOne({ key: 'site' }, { $set: patch });
      log('[seed] official social links added to settings');
    }
  }

  return { adminCreated: adminResult.created, createdServices, createdProducts };
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  connectDatabase()
    .then(() => seedDatabase({ quiet: false }))
    .then(async () => {
      console.log('[seed] complete');
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('[seed] failed:', error);
      await disconnectDatabase().catch(() => {});
      process.exit(1);
    });
}
