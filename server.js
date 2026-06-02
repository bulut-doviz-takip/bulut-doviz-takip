const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const cors = require("cors");
const axios = require("axios");
const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 5005;
const BASE_CURRENCY = process.env.BASE_CURRENCY || "USD";
const MONGO_URI = process.env.MONGO_URI;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

/* MongoDB Atlas Bağlantısı */
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB Atlas bağlantısı başarılı.");
  })
  .catch((error) => {
    console.log("MongoDB bağlantı hatası:", error.message);
  });

/* Favori Döviz Modeli */
const favoriteSchema = new mongoose.Schema({
  base: {
    type: String,
    required: true
  },
  target: {
    type: String,
    required: true
  },
  rate: {
    type: Number,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Favorite = mongoose.model("Favorite", favoriteSchema);

/* Döviz kurlarını API'den getir */
app.get("/api/rates", async (req, res) => {
  try {
    const base = (req.query.base || BASE_CURRENCY).toUpperCase();
    const url = `https://open.er-api.com/v6/latest/${base}`;

    const response = await axios.get(url);

    if (response.data.result !== "success") {
      return res.status(400).json({
        success: false,
        message: "Döviz verisi alınamadı."
      });
    }

    res.json({
      success: true,
      base: response.data.base_code,
      updated: response.data.time_last_update_utc,
      rates: response.data.rates
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sunucu hatası oluştu.",
      error: error.message
    });
  }
});

/* Döviz çevirici */
app.get("/api/convert", async (req, res) => {
  try {
    const from = (req.query.from || "USD").toUpperCase();
    const to = (req.query.to || "TRY").toUpperCase();
    const amount = Number(req.query.amount || 1);

    const response = await axios.get(`https://open.er-api.com/v6/latest/${from}`);

    if (response.data.result !== "success" || !response.data.rates[to]) {
      return res.status(400).json({
        success: false,
        message: "Çeviri işlemi yapılamadı."
      });
    }

    const rate = response.data.rates[to];
    const result = amount * rate;

    res.json({
      success: true,
      from,
      to,
      amount,
      rate,
      result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Çeviri sırasında hata oluştu.",
      error: error.message
    });
  }
});

/* Favori döviz kaydet */
app.post("/api/favorites", async (req, res) => {
  try {
    const { base, target, rate } = req.body;

    if (!base || !target || !rate) {
      return res.status(400).json({
        success: false,
        message: "Favori kaydı için tüm alanlar gereklidir."
      });
    }

    const favorite = await Favorite.create({
      base: base.toUpperCase(),
      target: target.toUpperCase(),
      rate
    });

    res.json({
      success: true,
      message: "Favori döviz bulut veritabanına kaydedildi.",
      favorite
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Favori kaydedilemedi.",
      error: error.message
    });
  }
});

/* Favorileri listele */
app.get("/api/favorites", async (req, res) => {
  try {
    const favorites = await Favorite.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      favorites
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Favoriler getirilemedi.",
      error: error.message
    });
  }
});

/* Favori sil */
app.delete("/api/favorites/:id", async (req, res) => {
  try {
    await Favorite.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Favori silindi."
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Favori silinemedi.",
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Bulut Döviz Takip sitesi çalışıyor: http://localhost:${PORT}`);
});