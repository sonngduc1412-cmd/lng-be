const mongoose = require("mongoose");

// TODO: sửa lại đúng URI & model của bạn
const MONGO_URI = "mongodb+srv://sonngduc1412_db_user:LanNhi123@cluster0.0jphixm.mongodb.net/lng_db?appName=Cluster0";
const db = require('./src/models');
const DailySpend = db.Ads;
async function run() {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");

    const targetShopId = new mongoose.Types.ObjectId("6881aba9c1bbdfc541b5cd4d");

    // Lấy những document có chứa shop này
    const docs = await DailySpend.find({ "by_seller.by_shop.shop_id": targetShopId });

    console.log(`Found ${docs.length} docs`);

    for (const doc of docs) {
        let totalSubtractForDoc = 0; // tổng spend bị trừ của cả doc (dùng để trừ total_spend)

        // Xử lý từng seller
        doc.by_seller = doc.by_seller.map((seller) => {
            let subtractForSeller = 0;

            // Lọc lại by_shop, đồng thời cộng spend của shop bị xoá
            seller.by_shop = seller.by_shop.filter((shop) => {
                if (shop.shop_id && shop.shop_id.equals(targetShopId)) {
                    subtractForSeller += Number(shop.spend || 0);
                    return false; // xoá shop này khỏi mảng
                }
                return true; // giữ lại shop khác
            });

            if (subtractForSeller > 0) {
                // Trừ vào seller.spend
                const oldSellerSpend = Number(seller.spend || 0);
                seller.spend = Math.max(0, oldSellerSpend - subtractForSeller);

                // Cộng dồn để lát nữa trừ vào total_spend
                totalSubtractForDoc += subtractForSeller;
            }
            return seller;
        });

        if (totalSubtractForDoc > 0) {
            const oldTotal = Number(doc.total_spend || 0);
            doc.total_spend = Math.max(0, oldTotal - totalSubtractForDoc);
        }

        await doc.save();
        console.log(
            `Updated doc ${doc._id}: -${totalSubtractForDoc.toFixed(2)} spend from total_spend`
        );
    }

    await mongoose.disconnect();
    console.log("Done");
}

run().catch((err) => {
    console.error(err);
    mongoose.disconnect();
});
