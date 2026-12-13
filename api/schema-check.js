import crypto from "crypto";

export default async function handler(req, res) {
  if (
    !process.env.RADAR_TOKEN ||
    req.headers.authorization !==
      `Bearer ${process.env.RADAR_TOKEN}`
  ) {
    return res.status(401).json({
      error: "Unauthorized"
    });
  }

  const appId = process.env.SHOPEE_APP_ID;
  const secret = process.env.SHOPEE_SECRET;

  if (!appId || !secret) {
    return res.status(500).json({
      error: "Missing Shopee credentials"
    });
  }

  const query = `
    query SchemaCheck {
      __schema {
        queryType {
          name
          fields {
            name
            description
            args {
              name
              description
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
        types {
          name
          kind
          description
          fields {
            name
            description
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
    }
  `;

  const payload = JSON.stringify({ query });
  const timestamp = Math.floor(Date.now() / 1000);

  const signature = crypto
    .createHash("sha256")
    .update(appId + timestamp + payload + secret)
    .digest("hex");

  try {
    const response = await fetch(
      "https://open-api.affiliate.shopee.tw/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            `SHA256 Credential=${appId}, ` +
            `Timestamp=${timestamp}, ` +
            `Signature=${signature}`
        },
        body: payload
      }
    );

    const result = await response.json();

    return res.status(response.status).json(result);
  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
