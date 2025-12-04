export const NOTIFICATION_SETTING_KEYS = {
    MAX_NOTIFICATION_RETRY: 'MAX_NOTIFICATION_RETRY',
    MAX_NOTIFICATION_RETENTION_DAYS: 'MAX_NOTIFICATION_RETENTION_DAYS',
    IS_NOTIFICATION_ENABLED: 'IS_NOTIFICATION_ENABLED'
};

export const EMAIL_SETTING_KEYS = {
    EMAIL_HOST: 'EMAIL_HOST',
    EMAIL_PORT: 'EMAIL_PORT',
    EMAIL_ADDRESS: 'EMAIL_ADDRESS',
    EMAIL_PASSWORD: 'EMAIL_PASSWORD'
};

export const SETTING_CATEGORIES = {
    EMAIL_CONFIG: 'EMAIL_CONFIG'
};

export const DEFAULT_VALUES = {
    MAX_RETRY: 0 as number,
    MAX_RETENTION_DAYS: 0 as number,
    IS_ENABLED: false as boolean,
    PORT: 0 as number,
    EMPTY_STRING: '' as string,
    DEFAULT_STRING_VALUE: '0',
    TRUE_STRING: 'true'
};

export const EMAIL_SETTING_DESCRIPTIONS = {
    EMAIL_HOST: 'SMTP server host for email configuration',
    EMAIL_PORT: 'SMTP server port for email configuration',
    EMAIL_ADDRESS: 'Email address for SMTP authentication',
    EMAIL_PASSWORD: 'Password for SMTP authentication'
};
