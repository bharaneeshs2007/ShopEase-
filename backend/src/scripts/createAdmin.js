import readline from 'readline';
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--') && i + 1 < argv.length) {
      args[token.slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

function askQuestion(rl, query, { hidden = false } = {}) {
  return new Promise((resolve) => {
    if (!hidden || !process.stdin.isTTY) {
      rl.question(query, (answer) => resolve(answer.trim()));
      return;
    }

    const onData = (char) => {
      const str = char.toString('utf8');
      if (str === '\r' || str === '\n' || str === '\u0004') {
        process.stdin.removeListener('data', onData);
      } else {
        process.stdout.write('\x1B[2K\x1B[200D' + query + '*'.repeat(rl.line.length));
      }
    };

    process.stdin.on('data', onData);
    rl.question(query, (answer) => {
      process.stdin.removeListener('data', onData);
      process.stdout.write('\n');
      resolve(answer.trim());
    });
  });
}

async function run() {
  const cliArgs = parseArgs(process.argv.slice(2));
  let name = cliArgs.name || process.env.ADMIN_NAME || '';
  let email = cliArgs.email || process.env.ADMIN_EMAIL || '';
  let password = cliArgs.password || process.env.ADMIN_PASSWORD || '';

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    console.log('\n=== ShopEase Secure First-Admin Setup ===\n');

    if (!name) {
      name = await askQuestion(rl, 'Admin Full Name: ');
    }
    if (!email) {
      email = await askQuestion(rl, 'Admin Email: ');
    }
    if (!password) {
      password = await askQuestion(rl, 'Admin Password (min 8 chars): ', { hidden: true });
    }

    rl.close();

    if (!name || name.length < 2) {
      throw new Error('Admin name must be at least 2 characters.');
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      throw new Error('Please provide a valid email address.');
    }
    if (!password || password.length < 8) {
      throw new Error('Admin password must be at least 8 characters for security.');
    }

    await connectDB(env.mongodbUri);

    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (user) {
      user.name = name;
      user.role = 'admin';
      user.isActive = true;
      user.password = password;
      await user.save();
      console.log(`Updated existing account "${normalizedEmail}" with admin privileges.`);
    } else {
      user = await User.create({
        name,
        email: normalizedEmail,
        password,
        role: 'admin',
        isActive: true,
      });
      await Promise.all([
        Cart.create({ user: user._id, items: [] }),
        Wishlist.create({ user: user._id, products: [] }),
      ]);
      console.log(`Created new admin account: ${normalizedEmail}`);
    }

    console.log('Admin setup complete. Keep your credentials private.\n');
  } finally {
    rl.close();
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('[ShopEase Admin Setup Error]', err.message);
  process.exit(1);
});
