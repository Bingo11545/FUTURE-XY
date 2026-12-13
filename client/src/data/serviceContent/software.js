export const softwareContent = {
  'telegram-bot-development': {
    h1: 'Telegram Bot Development in Ethiopia',
    intro: [
      'Telegram is where many Ethiopian businesses already talk to customers. A bot can handle the repetitive part of that conversation: order updates, support questions, notifications and internal alerts.',
      'FUTURE XY builds custom Telegram bots against the Bot API, with clear commands, safe access rules and integration to the systems you already run. Bots extend the website and the API rather than replacing them.',
    ],
    problems: [
      {
        title: 'The same questions are answered all day',
        text: 'Prices, hours and order status take staff time that could go to work only a person can do.',
      },
      {
        title: 'Orders and alerts arrive in the wrong place',
        text: 'Messages scattered across chats and groups make it easy to miss an order or a request.',
      },
      {
        title: 'Repetitive work is done by hand',
        text: 'Copying order details into a sheet or forwarding notifications is slow and produces errors.',
      },
    ],
    deliverables: [
      {
        title: 'Custom Telegram bot development',
        text: 'A bot built for the business, with commands and flows that match how the team works.',
      },
      {
        title: 'Automated customer support',
        text: 'Answers to common questions, with a clear path to a human when the question is unusual.',
      },
      {
        title: 'Order management bots',
        text: 'Order capture, status updates and confirmation messages sent to the right chat.',
      },
      {
        title: 'Notification bots',
        text: 'Alerts for new orders, form submissions, stock events or anything else the team must see.',
      },
      {
        title: 'Channel and group automation',
        text: 'Scheduled posts, moderation rules and access control for channels and groups you own.',
      },
      {
        title: 'API and database integration',
        text: 'Bots read and write through the existing API instead of keeping a second copy of the data.',
      },
      {
        title: 'Security and maintenance',
        text: 'Token handling, role rules, rate limits and dependency updates after launch.',
      },
    ],
    audience: [
      'Shops that take orders through Telegram',
      'Support teams answering the same questions repeatedly',
      'Businesses needing instant internal alerts',
      'Owners of channels and groups that need automation',
    ],
    process: [
      {
        title: 'Map the conversation',
        text: 'We list the questions, commands and notifications the bot must handle, and who may use each one.',
      },
      {
        title: 'Design the flows',
        text: 'Messages, buttons and fallbacks are written so the bot is understandable without instructions.',
      },
      {
        title: 'Build and integrate',
        text: 'The bot is built against the Bot API and connected to your API, database or spreadsheet.',
      },
      {
        title: 'Test and hand over',
        text: 'We test permissions and edge cases, deploy, and document the commands for your team.',
      },
    ],
    useCases: [
      {
        title: 'An order notification bot',
        text: 'A new order is posted to a staff group with the details and a button to mark it handled.',
      },
      {
        title: 'A support bot',
        text: 'Common questions are answered instantly, and anything else is routed to a person.',
      },
      {
        title: 'A channel publishing bot',
        text: 'Scheduled posts and formatted announcements go out without manual copying.',
      },
    ],
    faqs: [
      {
        question: 'What can a Telegram bot do for a business?',
        answer:
          'It can answer common questions, take structured order requests, send notifications to staff and customers, and run scheduled posts. Anything that needs judgement should still reach a person.',
      },
      {
        question: 'Do users need to install anything?',
        answer:
          'No. A bot is opened from a link inside Telegram. There is no app store step, which is one reason bots suit customers who already use the app.',
      },
      {
        question: 'Can the bot use our existing website data?',
        answer:
          'Yes, if the data is reachable through an API or a database. We integrate with what exists instead of creating a parallel system.',
      },
      {
        question: 'Is a bot secure?',
        answer:
          'A bot is as secure as its design. We keep the token out of client code, restrict admin commands by Telegram user ID and validate every input. Bot messages are not end-to-end encrypted, so sensitive personal data should not be collected in chat.',
      },
      {
        question: 'Can you maintain the bot after launch?',
        answer:
          'Yes. Bot API changes, dependency updates and new commands are handled under a maintenance arrangement.',
      },
    ],
  },

  'chrome-extension-development': {
    h1: 'Chrome Extension Development',
    intro: [
      'A Chrome extension puts a focused tool inside the browser where the work already happens. It can read a page, add an interface, automate a repeated step or connect a website to an internal system.',
      'FUTURE XY builds extensions on Manifest V3: popup interfaces, content scripts, background service workers and API integration. Permissions are kept as narrow as the task allows, and data handling is documented.',
    ],
    problems: [
      {
        title: 'Repetitive browser work',
        text: 'Copying data between tabs and systems by hand is slow, and errors increase with volume.',
      },
      {
        title: 'A tool that lives outside the workflow',
        text: 'A separate dashboard means leaving the page you are working on, which usually means the tool is not used.',
      },
      {
        title: 'Extensions that demand too much access',
        text: 'Broad host permissions and unclear data handling create risk and can block Chrome Web Store review.',
      },
    ],
    deliverables: [
      {
        title: 'Custom Chrome extension development',
        text: 'An extension built for one clear workflow instead of a general purpose add-on.',
      },
      {
        title: 'Browser productivity tools',
        text: 'Quick actions, shortcuts and side panels that remove repeated manual steps.',
      },
      {
        title: 'Website interaction tools',
        text: 'Content scripts that read or modify a page you are authorised to work with.',
      },
      {
        title: 'Workflow automation',
        text: 'Background tasks, scheduled checks and connections to internal APIs.',
      },
      {
        title: 'Chrome Extensions API integration',
        text: 'Tabs, storage, alarms, notifications and messaging used where they solve the task.',
      },
      {
        title: 'Permissions and security review',
        text: 'Narrow host access, safe message passing and no secrets shipped in the extension bundle.',
      },
      {
        title: 'Popup and options interfaces',
        text: 'Clear screens for the everyday action and the one-time configuration.',
      },
      {
        title: 'Testing and store preparation',
        text: 'Current Chrome testing, privacy disclosure and Chrome Web Store submission support.',
      },
    ],
    audience: [
      'Teams that repeat the same browser task daily',
      'Companies connecting a third-party website to an internal system',
      'Sales and operations staff working across several tabs',
      'Developers who need an internal browser tool',
    ],
    process: [
      {
        title: 'Define the workflow',
        text: 'We map the repeated steps, the websites involved and the data the extension must handle.',
      },
      {
        title: 'Check the constraints',
        text: 'Chrome API limits, site terms and store policy are checked before the build starts.',
      },
      {
        title: 'Build and test',
        text: 'The extension is built on Manifest V3 and tested against current Chrome releases.',
      },
      {
        title: 'Package and publish',
        text: 'We prepare the store listing, privacy details and submission, or package it for internal distribution.',
      },
    ],
    useCases: [
      {
        title: 'A data entry shortcut',
        text: 'Details captured on one page are formatted and inserted into the internal system in one action.',
      },
      {
        title: 'A monitoring tool',
        text: 'The extension checks a page on a schedule and shows a notification when something changes.',
      },
      {
        title: 'An internal helper',
        text: 'Staff get the company tools in a side panel without leaving the site they work in.',
      },
    ],
    faqs: [
      {
        question: 'Which browsers are supported?',
        answer:
          'The build targets Chrome and Chromium browsers. Edge and other Chromium browsers usually run the same package, while Firefox requires separate review and adjustment.',
      },
      {
        question: 'Will the extension be published on the Chrome Web Store?',
        answer:
          'That depends on the purpose. Internal tools are often distributed privately. Public listings need a developer account, a privacy disclosure and pass Google review, which we support but do not control.',
      },
      {
        question: 'Can the extension collect data from a website?',
        answer:
          'Only where the source site and its terms permit it and where you have the right to the data. We confirm that before building and keep permissions to the minimum needed.',
      },
      {
        question: 'How are permissions handled?',
        answer:
          'Every permission must be justified by a feature. We avoid broad host access where a single site is enough, and we explain each permission in plain language.',
      },
    ],
  },

  'electron-desktop-app-development': {
    h1: 'Electron Desktop App Development',
    intro: [
      'Some work needs a desktop application: local files, offline operation, hardware access or a tool that must run outside a browser. Electron makes that possible with web technology and a Node.js backend in one package.',
      'FUTURE XY builds Electron applications with React interfaces for Windows, macOS and Linux. Native capabilities such as file access, notifications and secure inter-process communication are implemented deliberately, and platform limits are documented before the build starts.',
    ],
    problems: [
      {
        title: 'A web tool that needs a desktop environment',
        text: 'Local file access and offline work are awkward or impossible in a browser tab, so the workflow stays manual.',
      },
      {
        title: 'Three desktop codebases',
        text: 'Separate builds for each operating system multiply cost and drift apart with every change.',
      },
      {
        title: 'Desktop security treated as an afterthought',
        text: 'Node integration left on and a wide preload bridge turn a small desktop app into a large security risk.',
      },
    ],
    deliverables: [
      {
        title: 'Custom Electron applications',
        text: 'Desktop software built for a specific workflow, with a React interface and Node.js behind it.',
      },
      {
        title: 'Windows, macOS and Linux support',
        text: 'One codebase packaged per platform, with the differences documented honestly.',
      },
      {
        title: 'Desktop interfaces',
        text: 'Window layouts, menus, keyboard shortcuts and notifications that behave like a desktop tool.',
      },
      {
        title: 'Local data storage',
        text: 'Local files, SQLite or an embedded store, with backup and export paths.',
      },
      {
        title: 'Backend and API integration',
        text: 'Calls to your existing API, with offline handling and clear sync behaviour.',
      },
      {
        title: 'Secure inter-process communication',
        text: 'Context isolation, a narrow preload bridge and no Node access in the renderer.',
      },
      {
        title: 'Packaging and distribution',
        text: 'Installers, code signing requirements and auto-update planning where the tooling allows.',
      },
      {
        title: 'Updates and maintenance',
        text: 'Dependency and Electron updates after release, because runtime support changes each year.',
      },
    ],
    audience: [
      'Businesses with a workflow that needs local files or offline use',
      'Teams replacing an old desktop tool',
      'Companies that need one application for several operating systems',
      'Products that must run outside the browser',
    ],
    process: [
      {
        title: 'Platform and risk review',
        text: 'We confirm which operating systems are required and which packaging or signing steps are realistic.',
      },
      {
        title: 'Architecture',
        text: 'Main process, renderer, preload bridge and storage are defined before features are built.',
      },
      {
        title: 'Build and test',
        text: 'Features are built and tested on each target platform, including offline and update behaviour.',
      },
      {
        title: 'Package and release',
        text: 'Installers are built, distribution is agreed and the update path is documented.',
      },
    ],
    useCases: [
      {
        title: 'An offline data collection tool',
        text: 'Records are stored locally and synchronised when a connection is available.',
      },
      {
        title: 'A desktop companion to a web product',
        text: 'The same account and data, with local file access the browser cannot provide.',
      },
      {
        title: 'An internal operations tool',
        text: 'Staff use one application for tasks that previously needed several manual steps.',
      },
    ],
    faqs: [
      {
        question: 'What is Electron?',
        answer:
          'Electron packages a Chromium browser and a Node.js runtime into one desktop application. It lets a team reuse web skills for desktop software, at the cost of a larger install size than a native build.',
      },
      {
        question: 'Can you build for macOS?',
        answer:
          'Only where the required Apple hardware, signing certificate and account access are available. Packaging and notarisation rules are strict, so we confirm this before development rather than after.',
      },
      {
        question: 'How large is an Electron application?',
        answer:
          'Usually tens of megabytes because the runtime is included. That is normal for the framework. If install size or memory use is critical, we say so before choosing Electron.',
      },
      {
        question: 'How are updates delivered?',
        answer:
          'An auto-update channel can be added where the distribution method supports it. For signed store distribution, updates go through that store instead.',
      },
      {
        question: 'Is an Electron app as secure as a native app?',
        answer:
          'It can be reasonably secure when the renderer is isolated, the preload bridge is narrow and dependencies are updated. It is not automatically secure, which is why those settings are part of the build.',
      },
    ],
  },
};
