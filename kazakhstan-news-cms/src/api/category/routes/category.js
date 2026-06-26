"use strict";
/**
 * category router
 */
const { factories } = require("@strapi/strapi");

module.exports = factories.createCoreRouter('api::category.category', {
    config: {
        find: { auth: false },
        findOne: { auth: false },
    },
});
