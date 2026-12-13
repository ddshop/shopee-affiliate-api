module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  try {
    const shopId = 50662979;
    const itemId = 24442367067;

    const url =
      "https://shopee.tw/api/v4/pdp/get_pc" +
      `?item_id=${itemId}` +
      `&shop_id=${shopId}` +
      "&tz_offset_in_minutes=480" +
      "&detail_level=0" +
      "&incoming_pdp_page_source=0" +
      "&incoming_pdp_page_scenario=0";

    const response = await fetch(url, {
      headers: {
        "Accept": "application/json"
      }
    });

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      return res.status(200).json({
        success: false,
        httpStatus: response.status,
        message: "未取得 JSON 資料",
        preview: raw.slice(0, 500)
      });
    }

    const models = [];

    function scan(obj) {
      if (!obj || typeof obj !== "object") return;

      if (Array.isArray(obj.models)) {
        for (const model of obj.models) {
          const types = (model.price_stocks || [])
            .map(stock => stock.promotion_type);

          models.push({
            modelId: model.model_id,
            name: model.name,
            price: model.price == null
              ? null : model.price / 100000,
            originalPrice: model.price_before_discount == null
              ? null : model.price_before_discount / 100000,
            promotionId: model.promotion_id,
            promotionTypes: types,
            suspectedExclusive: types.includes(502)
          });
        }
      }

      for (const value of Object.values(obj)) {
        if (typeof value === "object") {
          scan(value);
        }
      }
    }

    scan(data);

    return res.status(200).json({
      success: response.ok && models.length > 0,
      httpStatus: response.status,
      shopId,
      itemId,
      error: data.error ?? null,
      models,
      availableKeys: Object.keys(data)
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
