"use strict";
/**
 * source router
 */
const { factories } = require("@strapi/strapi");

module.exports = factories.createCoreRouter('api::source.source', {
    config: {
        find: { auth: false },
        findOne: { auth: false },
    },
});
