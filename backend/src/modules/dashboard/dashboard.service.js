import { ProductModel } from '../../models/Product.js';
import { ServiceModel } from '../../models/Service.js';
import { ContactMessageModel } from '../../models/ContactMessage.js';
import { OrderModel } from '../../models/Order.js';
import { countByStatus as countMessages } from '../contacts/contact.service.js';
import { countByStatus as countOrders } from '../orders/order.service.js';

export async function getOverview() {
  const [
    totalServices,
    publishedServices,
    totalProducts,
    publishedProducts,
    totalMessages,
    messageStatus,
    orderStatus,
    pendingOrders,
    recentMessages,
    recentOrders,
  ] = await Promise.all([
    ServiceModel.countDocuments(),
    ServiceModel.countDocuments({ status: 'published' }),
    ProductModel.countDocuments(),
    ProductModel.countDocuments({ status: 'published' }),
    ContactMessageModel.countDocuments(),
    countMessages(),
    countOrders(),
    OrderModel.countDocuments({ status: 'pending' }),
    ContactMessageModel.find().sort({ createdAt: -1 }).limit(5).lean(),
    OrderModel.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  return {
    counts: {
      services: totalServices,
      publishedServices,
      products: totalProducts,
      publishedProducts,
      messages: totalMessages,
      unreadMessages: messageStatus.unread ?? 0,
      orders: Object.values(orderStatus).reduce((sum, value) => sum + value, 0),
      pendingOrders,
    },
    messageStatus,
    orderStatus,
    recentMessages,
    recentOrders,
  };
}
