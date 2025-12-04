module.exports = {
    apps: [
      {
        name: 'phf-api-dev',
        script: 'node_modules/ts-node-dev/lib/bin.js',
        args: '--respawn --transpile-only --exit-child src/server.ts',
        env: {
          NODE_ENV: 'development',
          ENV_FILE: '.env.dev'
        }
      },
      {
        name: 'phf-api-uat',
        script: 'node_modules/ts-node-dev/lib/bin.js',
        args: '--respawn --transpile-only --exit-child src/server.ts',
        env: {
          NODE_ENV: 'uat',
          ENV_FILE: '.env.uat'
        }
      },
      {
        name: 'phf-api-prod',
        script: 'node_modules/ts-node-dev/lib/bin.js',
        args: '--respawn --transpile-only --exit-child src/server.ts',
        env: {
          NODE_ENV: 'production',
          ENV_FILE: '.env.prod'
        }
      }

    ]
  };