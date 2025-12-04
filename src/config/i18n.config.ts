import i18n from 'i18n';
import path from 'path';
import config from './index';

i18n.configure({
  locales: ['en', 'zh', 'vi'],
  defaultLocale: 'en',
  directory: path.join('./', 'locales'),
  cookie: 'lang',
  queryParameter: 'lang',
  objectNotation: true,
  syncFiles: true,
  autoReload: config.env === 'development',
});

export default i18n;
