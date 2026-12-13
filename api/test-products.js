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
        __schema {
          queryType {
            name
            fields {
              name
              description
              args {
                name
                description
              }
            }
          }
          types {
            name
            description
            fields {
              name
              description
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

    const schema = data?.data?.__schema;

    if (!schema) {
      return res.status(200).json(data);
    }

    const keywords =
      /product|item|offer|price|discount|member|membership|brand|promotion|voucher|coupon|exclusive|benefit/i;

    const relevantTypes = schema.types.filter(type =>
      !type.name.startsWith("__") &&
      (
        keywords.test(type.name) ||
        (type.fields || []).some(field =>
          keywords.test(field.name)
        )
      )
    );

    return res.status(200).json({
      success: true,
      availableQueries: schema.queryType?.fields,
      relevantTypes
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
