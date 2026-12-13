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
        full: listItemFeeds(feedMode: FULL) {
          feeds {
            datafeedId
            referenceId
            datafeedName
            description
            totalCount
            date
            feedMode
          }
        }

        delta: listItemFeeds(feedMode: DELTA) {
          feeds {
            datafeedId
            referenceId
            datafeedName
            description
            totalCount
            date
            feedMode
          }
        }

        row: __type(name: "ItemFeedDataRow") {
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

    return res.status(200).json(data);

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
