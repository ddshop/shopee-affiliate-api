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

    const query = `
      query {
        root: __type(name: "Query") {
          fields {
            name
            args {
              name
              type {
                kind
                name
                ofType {
                  kind
                  name
                }
              }
            }
          }
        }

        feedMode: __type(name: "FeedMode") {
          enumValues {
            name
          }
        }

        feedData: __type(name: "ItemFeedDataConnection") {
          fields {
            name
            type {
              kind
              name
              ofType {
                kind
                name
                ofType {
                  kind
                  name
                  ofType {
                    kind
                    name
                  }
                }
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

    const response = await fetch(
      "https://open-api.affiliate.shopee.tw/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`
        },
        body: payload
      }
    );

    const data = await response.json();

    if (data.errors) {
      return res.status(200).json(data);
    }

    return res.status(200).json({
      queries: data.data?.root?.fields?.filter(
        field => /feed/i.test(field.name)
      ),
      feedMode: data.data?.feedMode,
      feedData: data.data?.feedData
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};
