module.exports = {
  apps: [
    {
      name: 'homeopms',
      script: 'npm',
      args: 'run dev',
      instances: 1,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
        ENABLE_LAN_MODE: 'true'
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: true,
      max_memory_restart: '500M',
      ignore_watch: ['node_modules', '.next', 'logs'],
      listen_timeout: 10000,
      kill_timeout: 5000
    }
  ],
  deploy: {
    production: {
      user: 'node',
      host: 'localhost',
      ref: 'origin/main',
      repo: 'git@github.com:repo.git',
      path: '/var/www/homeopms',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production'
    }
  }
};
