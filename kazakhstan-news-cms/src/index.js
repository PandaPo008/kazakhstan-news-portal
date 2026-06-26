"use strict";
// import type { Core } from '@strapi/strapi';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = {
    /**
     * An asynchronous register function that runs before
     * your application is initialized.
     */
    register( /* { strapi }: { strapi: Core.Strapi } */) { },
    /**
     * An asynchronous bootstrap function that runs after Strapi starts.
     */
    bootstrap({ strapi }) {
        const cronEnabled = process.env.CRON_ENABLED !== 'false';
        const parserEnabled = process.env.AUTO_PARSER_ENABLED !== 'false';
        const cronRule = process.env.AUTO_PARSER_CRON || '0 */5 * * * *';
        const limit = process.env.AUTO_PARSER_LIMIT || '3';
        strapi.log.info(`Автопарсинг ЖКХ News: cron=${cronEnabled ? 'on' : 'off'}, parser=${parserEnabled ? 'on' : 'off'}, rule=${cronRule}, limit=${limit}`);
    },
};
