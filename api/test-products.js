const crypto = require("crypto");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  try {
    const appId = process.env.SHOPEE_APP_ID;
    const secret = process.env.SHOPEE_SECRET;

    if (!appId || !secret) {
      return res.status(500).json({
        error: "尚未設定 API 金鑰"
      });
    }

    const endpoint =
      "https://open-api.affiliate.shopee.tw/graphql";

    const query = `
      query {
        product: __type(name: "ProductOfferV2") {
          name
          fields {
            name
            type {
              name
              kind
              ofType {
                name
                kind
              }
            }
          }
        }

        feed: __type(name: "ItemFeed") {
          name
          fields {
            name
            type {
              name
              kind
              ofType {
                name
                kind
              }
            }
          }
        }

        feedData: __type(name: "ItemFeedDataConnection") {
          name
          fields {
            name
            type {
              name
              kind
              ofType {
                name
                kind
              }
            }
          }
        }
      }
    `;

    const payload = JSON.stringify({ query });

    const timestamp =
      Math.floor(Date.now() / 1000).toString();

    const signature = crypto
      .createHash("sha256")
      .update(appId + timestamp + payload + secret)
      .digest("hex");

    const authorization =
      `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: authorization
      },
      body: payload
    });

    const data = await response.json();

    if (data.errors) {
      return res.status(200).json(data);
    }

    const result = {};

    for (const [key, value] of Object.entries(data.data || {})) {
      result[key] = value?.fields?.map(field => ({
        name: field.name,
        type: field.type.name || field.type.ofType?.name || field.type.kind
      })) || [];
    }

    res.setHeader(
      "Content-Type",
      "text/plain; charset=utf-8"
    );

    return res.status(200).send(
      JSON.stringify(result, null, 2)
    );

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};
