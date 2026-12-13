const crypto = require("crypto");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  try {
    const appId = process.env.SHOPEE_APP_ID;
    const secret = process.env.SHOPEE_SECRET;
    const radarToken = process.env.RADAR_TOKEN;

    if (!appId || !secret || !radarToken) {
      return res.status(500).json({
        success: false,
        error: "尚未設定必要環境變數"
      });
    }

    if (req.headers.authorization !== `Bearer ${radarToken}`) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized"
      });
    }

    const page = Math.min(
      10000,
      Math.max(1, parseInt(req.query.page, 10) || 1)
    );

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const keyword = String(
      req.query.keyword || ""
    ).trim().slice(0, 100);

    const sortType = parseInt(
      req.query.sortType, 10
    );

    const productCatId = parseInt(
      req.query.productCatId, 10
    );

    const itemId = String(
      req.query.itemId || ""
    ).trim();

    const args = [
      "shopId: 50662979",
      `page: ${page}`,
      `limit: ${limit}`
    ];

    if (keyword) {
      args.push(
        `keyword: ${JSON.stringify(keyword)}`
      );
    }

    if (Number.isInteger(sortType)) {
      args.push(`sortType: ${sortType}`);
    }

    if (
      Number.isInteger(productCatId) &&
      productCatId > 0
    ) {
      args.push(`productCatId: ${productCatId}`);
    }

    if (/^\d{1,18}$/.test(itemId)) {
      args.push(`itemId: ${itemId}`);
    }

    const query = `
      query {
        productOfferV2(
          ${args.join("\n")}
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
            commissionRate
            imageUrl
            productLink
            offerLink
            productCatIds
            ratingStar
            periodStartTime
            periodEndTime
          }
          pageInfo {
            page
            hasNextPage
          }
        }
      }
    `;

    const payload = JSON.stringify({ query });

    const timestamp = Math.floor(
      Date.now() / 1000
    ).toString();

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

    if (!response.ok || data.errors) {
      return res.status(502).json({
        success: false,
        errors: data.errors || "Shopee API error"
      });
    }

    const result = data.data?.productOfferV2;

    if (!result || !Array.isArray(result.nodes)) {
      return res.status(502).json({
        success: false,
        error: "未取得有效商品資料"
      });
    }

    return res.status(200).json({
      success: true,
      version: "3.0",
      shopId: 50662979,
      page,
      count: result.nodes.length,
      hasNextPage: result.pageInfo?.hasNextPage ?? false,
      updatedAt: new Date().toISOString(),
      filters: {
        keyword: keyword || null,
        sortType: Number.isInteger(sortType)
          ? sortType : null,
        productCatId: Number.isInteger(productCatId)
          ? productCatId : null,
        itemId: itemId || null
      },
      products: result.nodes
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
