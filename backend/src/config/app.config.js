const appConfig = Object.freeze({
  jsonLimit: '1mb',
  requestLogging: process.env.NODE_ENV !== 'test',
});

module.exports = appConfig;
