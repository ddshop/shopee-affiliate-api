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
        productOfferV2(
          shopId: 50662979
          keyword: "好惠買 抽取柔拭萬用紙巾"
          page: 1
          limit: 20
        ) {
          nodes {
            itemId
            shopId
            shopName
            productName
            price
            priceMin
            priceMax
            priceDiscountRate
            sales
            commission
            commissionRate
            imageUrl
            productLink
            offerLink
          }
          pageInfo {
            page
            hasNextPage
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

    return res.status(200).json(data);

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
