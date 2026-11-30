
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Barang = {
  id: number;
  nama: string;
  kategori: string;
  stok: number;
  harga: number;
};

type ItemData = {
  item_id: number;
  item: {
    name: string | null;
    stok: number | null;
    description: string | null;
    price: number | null;
  };
};

export default function Home() {
  const router = useRouter();

  const [barang, setBarang] = useState<Barang[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [nama, setNama] = useState("");
  const [kategori, setKategori] = useState("");
  const [stok, setStok] = useState("");
  const [harga, setHarga] = useState("");
  const [editId, setEditId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  // MEMERIKSA TOKEN DAN MENGAMBIL DATA
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    fetchBarang();
  }, []);

  // GET SEMUA BARANG
  async function fetchBarang() {
    setLoading(true);
    setApiError("");

    try {
      const response = await fetch(`${apiUrl}/items`);

      if (!response.ok) {
        throw new Error("Gagal mengambil data barang dari API.");
      }

      const data = await response.json();

      const barangAPI: Barang[] = (data.items as ItemData[]).map(
        (dataItem) => ({
          id: dataItem.item_id,
          nama: dataItem.item.name || "",
          kategori: dataItem.item.description || "",
          stok: dataItem.item.stok ?? 0,
          harga: dataItem.item.price ?? 0,
        })
      );

      setBarang(barangAPI);
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
    }
  }

  // TOKEN
  function getToken() {
    return localStorage.getItem("token");
  }

  // RESET FORM
  function resetForm() {
    setNama("");
    setKategori("");
    setStok("");
    setHarga("");
    setEditId(null);
    setShowForm(false);
  }

  // TAMBAH DAN EDIT BARANG
  async function simpanBarang() {
    if (!nama.trim() || !kategori.trim() || stok === "" || harga === "") {
      alert("Mohon lengkapi seluruh data barang!");
      return;
    }

    if (Number(stok) < 0 || Number(harga) < 0) {
      alert("Stok dan harga tidak boleh negatif!");
      return;
    }

    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    setSaving(true);
    setApiError("");

    try {
      let idBarang = editId;

      // ID BARANG BARU
      if (editId === null) {
        idBarang =
          barang.length > 0
            ? Math.max(...barang.map((item) => item.id)) + 1
            : 1;
      }

      const payload = {
        name: nama.trim(),
        stok: Number(stok),
        description: kategori.trim(),
        price: Number(harga),
      };

      const method = editId !== null ? "PUT" : "POST";

      const response = await fetch(`${apiUrl}/items/${idBarang}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Gagal menyimpan barang.");
      }

      alert(
        editId !== null
          ? "Barang berhasil diperbarui!"
          : "Barang berhasil ditambahkan!"
      );

      resetForm();
      await fetchBarang();
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan."
      );
      alert(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setSaving(false);
    }
  }

  // EDIT BARANG
  function editBarang(item: Barang) {
    setNama(item.nama);
    setKategori(item.kategori);
    setStok(String(item.stok));
    setHarga(String(item.harga));
    setEditId(item.id);
    setShowForm(true);
  }

  // DELETE BARANG
  async function hapusBarang(id: number) {
    const konfirmasi = confirm("Yakin ingin menghapus barang ini?");

    if (!konfirmasi) return;

    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const response = await fetch(`${apiUrl}/items/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Gagal menghapus barang.");
      }

      alert("Barang berhasil dihapus!");
      await fetchBarang();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menghapus barang."
      );
    }
  }

  // LOGOUT
  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    router.replace("/login");
  }

  // FORMAT RUPIAH
  function formatRupiah(value: number) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value);
  }

  // PENCARIAN
  const filteredBarang = barang.filter((item) =>
    item.nama.toLowerCase().includes(search.toLowerCase())
  );

  // STATISTIK
  const totalStok = barang.reduce((total, item) => total + item.stok, 0);

  const stokMenipis = barang.filter((item) => item.stok <= 5).length;

  const totalNilai = barang.reduce(
    (total, item) => total + item.stok * item.harga,
    0
  );

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <div>
            <h2>Stockify</h2>
            <span>Inventory System</span>
          </div>
        </div>

        <div className="menu-label">MENU UTAMA</div>

        <nav className="menu">
          <a className="menu-item active" href="#">
            <span>▦</span> Dashboard
          </a>
          <a className="menu-item" href="#barang">
            <span>▤</span> Data Barang
          </a>
          <a className="menu-item" href="#barang">
            <span>↗</span> Stock Barang
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <span>Pengelola Stock</span>
            </div>
          </div>

          <button
            onClick={logout}
            style={{
              width: "100%",
              marginTop: "18px",
              padding: "12px",
              borderRadius: "10px",
              border: "1px solid #374151",
              background: "transparent",
              color: "white",
              cursor: "pointer",
            }}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Menu / Dashboard</p>
            <h1>Dashboard</h1>
          </div>

          <div className="topbar-right">
            <div className="online">
              <span className="online-dot"></span>
              Sistem Aktif
            </div>
            <div className="top-avatar">A</div>
          </div>
        </header>

        <section className="welcome">
          <div>
            <p className="welcome-label">INVENTORY MANAGEMENT SYSTEM</p>
            <h2>Selamat datang di Stockify 👋</h2>
            <p>Kelola dan pantau persediaan barang dengan lebih mudah.</p>
          </div>
          <div className="welcome-icon">▣</div>
        </section>

        {apiError && (
          <div
            style={{
              padding: "15px",
              marginBottom: "20px",
              background: "#fee2e2",
              color: "#991b1b",
              borderRadius: "10px",
            }}
          >
            {apiError}
          </div>
        )}

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total Jenis Barang</span>
              <div className="stat-icon blue">▤</div>
            </div>
            <h3>{barang.length}</h3>
            <p>Produk terdaftar</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Total Stock</span>
              <div className="stat-icon green">▦</div>
            </div>
            <h3>{totalStok}</h3>
            <p>Unit barang tersedia</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Stock Menipis</span>
              <div className="stat-icon orange">⚠</div>
            </div>
            <h3>{stokMenipis}</h3>
            <p>Barang dengan stock ≤ 5</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Nilai Persediaan</span>
              <div className="stat-icon purple">Rp</div>
            </div>
            <h3 className="value-stock">{formatRupiah(totalNilai)}</h3>
            <p>Estimasi nilai stock</p>
          </div>
        </section>

        <section className="table-card" id="barang">
          <div className="table-heading">
            <div>
              <h2>Daftar Barang</h2>
              <p>Kelola data barang yang tersimpan</p>
            </div>

            <button
              className="add-button"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
            >
              + Tambah Barang
            </button>
          </div>

          <div className="search-area">
            <input
              type="text"
              placeholder="Cari nama barang..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>NO</th>
                  <th>NAMA BARANG</th>
                  <th>KATEGORI</th>
                  <th>STOCK</th>
                  <th>HARGA</th>
                  <th>STATUS</th>
                  <th>AKSI</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="empty">
                      Memuat data barang dari API...
                    </td>
                  </tr>
                ) : (
                  filteredBarang.map((item, index) => (
                    <tr key={item.id}>
                      <td>{index + 1}</td>
                      <td className="product-name">{item.nama}</td>
                      <td>{item.kategori}</td>
                      <td>
                        <strong>{item.stok}</strong>
                      </td>
                      <td>{formatRupiah(item.harga)}</td>
                      <td>
                        <span
                          className={`status ${
                            item.stok <= 5 ? "low" : "available"
                          }`}
                        >
                          {item.stok <= 5 ? "Stock Menipis" : "Tersedia"}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="edit-button"
                            onClick={() => editBarang(item)}
                            title="Edit"
                          >
                            ✎
                          </button>
                          <button
                            className="delete-button"
                            onClick={() => hapusBarang(item.id)}
                            title="Hapus"
                          >
                            ×
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}

                {!loading && filteredBarang.length === 0 && (
                  <tr>
                    <td colSpan={7} className="empty">
                      {search
                        ? "Barang tidak ditemukan."
                        : "Belum ada barang tersimpan."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="table-footer">
            Menampilkan {filteredBarang.length} barang
          </div>
        </section>

        <footer className="footer">
          Stockify Inventory System © 2026
        </footer>
      </section>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-heading">
              <div>
                <h2>{editId !== null ? "Edit Barang" : "Tambah Barang"}</h2>
                <p>Lengkapi informasi barang di bawah ini.</p>
              </div>
              <button className="close-button" onClick={resetForm}>
                ×
              </button>
            </div>

            <div className="form-group">
              <label>Nama Barang</label>
              <input
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Masukkan nama barang"
              />
            </div>

            <div className="form-group">
              <label>Kategori</label>
              <input
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                placeholder="Masukkan kategori"
              />
            </div>

            <div className="form-group">
              <label>Jumlah Stock</label>
              <input
                type="number"
                min="0"
                value={stok}
                onChange={(e) => setStok(e.target.value)}
                placeholder="Masukkan jumlah stock"
              />
            </div>

            <div className="form-group">
              <label>Harga Barang (Rp)</label>
              <input
                type="number"
                min="0"
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
                placeholder="Masukkan harga barang"
              />
            </div>

            <div className="modal-actions">
              <button className="cancel-button" onClick={resetForm}>
                Batal
              </button>
              <button
                className="save-button"
                onClick={simpanBarang}
                disabled={saving}
              >
                {saving
                  ? "Menyimpan..."
                  : editId !== null
                    ? "Simpan Perubahan"
                    : "Simpan Barang"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
