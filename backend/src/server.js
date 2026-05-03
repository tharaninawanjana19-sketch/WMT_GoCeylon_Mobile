require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

// ─── Start Server ─────────────────────────────────────────────────────────────
const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log('');
      console.log('╔══════════════════════════════════════════╗');
      console.log('║       🌿  GoCeylon API Server  🌿        ║');
      console.log('╠══════════════════════════════════════════╣');
      console.log(`║  Environment : ${(process.env.NODE_ENV || 'development').padEnd(25)}║`);
      console.log(`║  Port        : ${String(PORT).padEnd(25)}║`);
      console.log(`║  Base URL    : http://localhost:${PORT}/api/v1 ║`);
      console.log('╚══════════════════════════════════════════╝');
      console.log('');
    });

    // ─── Graceful Shutdown ────────────────────────────────────────────────────
    const shutdown = (signal) => {
      console.log(`\n⚠️  Received ${signal}. Shutting down gracefully...`);
      server.close(() => {
        console.log('✅ HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('unhandledRejection', (err) => {
      console.error(`❌ Unhandled Promise Rejection: ${err.message}`);
      server.close(() => process.exit(1));
    });

    process.on('uncaughtException', (err) => {
      console.error(`❌ Uncaught Exception: ${err.message}`);
      process.exit(1);
    });
  } catch (err) {
    console.error(`❌ Server startup failed: ${err.message}`);
    process.exit(1);
  }
};

startServer();
