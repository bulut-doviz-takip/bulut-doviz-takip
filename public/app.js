const popularCurrencies = ["TRY", "EUR", "USD", "GBP", "JPY", "CHF", "CAD", "AUD", "SAR", "AED"];

async function loadRates() {
  const base = document.getElementById("baseSelect").value;
  const container = document.getElementById("ratesContainer");

  container.innerHTML = "<p>Veriler yükleniyor...</p>";

  try {
    const response = await fetch(`/api/rates?base=${base}`);
    const data = await response.json();

    if (!data.success) {
      container.innerHTML = "<p>Veriler alınamadı.</p>";
      return;
    }

    document.getElementById("baseCurrency").textContent = data.base;
    document.getElementById("updatedTime").textContent = new Date(data.updated).toLocaleString("tr-TR");

    container.innerHTML = "";

    popularCurrencies.forEach(currency => {
      if (currency !== data.base && data.rates[currency]) {
        const rate = data.rates[currency];

        const card = document.createElement("div");
        card.className = "rate-card";

        card.innerHTML = `
          <h3>${currency}</h3>
          <p>${rate.toFixed(4)}</p>
          <small>1 ${data.base} = ${rate.toFixed(4)} ${currency}</small>
          <button class="fav-btn" onclick="addFavorite('${data.base}', '${currency}', ${rate})">
            Favorilere Ekle
          </button>
        `;

        container.appendChild(card);
      }
    });

  } catch (error) {
    container.innerHTML = "<p>Sunucuya bağlanılamadı.</p>";
  }
}

async function convertCurrency() {
  const amount = document.getElementById("amount").value;
  const from = document.getElementById("fromCurrency").value;
  const to = document.getElementById("toCurrency").value;
  const resultBox = document.getElementById("convertResult");

  resultBox.textContent = "Hesaplanıyor...";

  try {
    const response = await fetch(`/api/convert?from=${from}&to=${to}&amount=${amount}`);
    const data = await response.json();

    if (!data.success) {
      resultBox.textContent = "Çeviri yapılamadı.";
      return;
    }

    resultBox.textContent = `${data.amount} ${data.from} = ${data.result.toFixed(2)} ${data.to}`;
  } catch (error) {
    resultBox.textContent = "Bağlantı hatası oluştu.";
  }
}

async function addFavorite(base, target, rate) {
  try {
    const response = await fetch("/api/favorites", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        base,
        target,
        rate
      })
    });

    const data = await response.json();

    if (data.success) {
      alert(`${base}/${target} favorilere eklendi.`);
      loadFavorites();
    } else {
      alert("Favori eklenemedi.");
    }
  } catch (error) {
    alert("Sunucu bağlantı hatası.");
  }
}

async function loadFavorites() {
  const favoritesContainer = document.getElementById("favoritesContainer");

  if (!favoritesContainer) return;

  favoritesContainer.innerHTML = "<p>Favoriler yükleniyor...</p>";

  try {
    const response = await fetch("/api/favorites");
    const data = await response.json();

    if (!data.success || data.favorites.length === 0) {
      favoritesContainer.innerHTML = "<p>Henüz favori döviz eklenmedi.</p>";
      return;
    }

    favoritesContainer.innerHTML = "";

    data.favorites.forEach(fav => {
      const card = document.createElement("div");
      card.className = "favorite-card";

      card.innerHTML = `
        <div>
          <h3>${fav.base}/${fav.target}</h3>
          <p>Kur: ${Number(fav.rate).toFixed(4)}</p>
          <small>${new Date(fav.createdAt).toLocaleString("tr-TR")}</small>
        </div>

        <button class="delete-btn" onclick="deleteFavorite('${fav._id}')">
          Sil
        </button>
      `;

      favoritesContainer.appendChild(card);
    });

  } catch (error) {
    favoritesContainer.innerHTML = "<p>Favoriler getirilemedi.</p>";
  }
}

async function deleteFavorite(id) {
  try {
    const response = await fetch(`/api/favorites/${id}`, {
      method: "DELETE"
    });

    const data = await response.json();

    if (data.success) {
      loadFavorites();
    } else {
      alert("Favori silinemedi.");
    }
  } catch (error) {
    alert("Sunucu bağlantı hatası.");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadRates();
  loadFavorites();
});