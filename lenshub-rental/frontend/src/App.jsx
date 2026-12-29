import { useEffect, useState } from "react";
import {
  createRental,
  extendRental,
  fetchDevices,
  fetchHealth,
  fetchRentalDetail,
  fetchRentals,
  fetchReturnReport,
  pickUpRental,
  returnRental,
} from "./api/rentalsApi";

const INITIAL_FORM = {
  deviceId: "1",
  customerName: "",
  startDate: "2026-12-24",
  endDate: "2026-12-25",
};

const STATUS_LABELS = {
  RESERVED: "Đã đặt",
  PICKED_UP: "Đang thuê",
  RETURNED: "Đã trả",
  CANCELLED: "Đã huỷ",
};

const CATEGORY_LABELS = {
  CAMERA: "Máy ảnh (CAMERA)",
  LENS: "Ống kính (LENS)",
};

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} VND`;

export default function App() {
  const [today, setToday] = useState("...");
  const [devices, setDevices] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filters, setFilters] = useState({ status: "", category: "", date: "" });
  const [banner, setBanner] = useState(null);

  const [extendTarget, setExtendTarget] = useState(null);
  const [newEndDate, setNewEndDate] = useState("");
  const [returnTarget, setReturnTarget] = useState(null);
  const [damageFee, setDamageFee] = useState("0");
  const [historyDetail, setHistoryDetail] = useState(null);

  const [reportRange, setReportRange] = useState({ from: "2026-12-01", to: "2026-12-21" });
  const [reportData, setReportData] = useState(null);

  async function refreshList(nextFilters = filters) {
    try {
      const [healthData, rentalsData] = await Promise.all([fetchHealth(), fetchRentals(nextFilters)]);
      setToday(healthData.today);
      setRentals(rentalsData.rentals);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList();
    fetchDevices()
      .then((data) => setDevices(data.devices))
      .catch((err) => setBanner({ type: "err", text: err.message }));
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createRental({ ...form, deviceId: Number(form.deviceId) });
      setBanner({ type: "ok", text: `Đã tạo đơn #${data.rental.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function changeFilter(field, value) {
    const next = { ...filters, [field]: value };
    setFilters(next);
    refreshList(next);
  }

  async function handlePickup(rental) {
    try {
      const data = await pickUpRental(rental.id);
      setBanner({ type: "ok", text: `Đơn #${data.rental.id} đã chuyển sang Đang thuê` });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleExtendSubmit(event) {
    event.preventDefault();
    if (!extendTarget) return;
    try {
      const data = await extendRental(extendTarget.id, newEndDate);
      setBanner({
        type: "ok",
        text: `Đã gia hạn đơn #${data.rental.id} đến ${data.rental.endDate} (phí lần này: ${money(data.fee)})`,
      });
      setHistoryDetail({ rental: data.rental, history: data.history });
      setExtendTarget(null);
      setNewEndDate("");
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleReturnSubmit(event) {
    event.preventDefault();
    if (!returnTarget) return;
    try {
      const feeNum = damageFee === "" ? 0 : Number(damageFee);
      const data = await returnRental(returnTarget.id, feeNum);
      const r = data.rental;
      setBanner({
        type: "ok",
        text: `Đã trả đơn #${r.id}: phí trễ ${money(r.lateFee)}, hư hỏng ${money(r.damageFee)}, hoàn cọc ${money(r.refundAmount)}, thu thêm ${money(r.extraCharge)}`,
      });
      setReturnTarget(null);
      setDamageFee("0");
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(rental) {
    try {
      const data = await fetchRentalDetail(rental.id);
      setHistoryDetail(data);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleRunReport(event) {
    event.preventDefault();
    try {
      const data = await fetchReturnReport(reportRange.from, reportRange.to);
      setReportData(data);
      setBanner(null);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  return (
    <div>
      <h1>LensHub</h1>
      <div className="meta">Quản lý thuê thiết bị chụp ảnh · Ngày hệ thống: {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Tạo đơn thuê</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <select value={form.deviceId} onChange={(e) => setForm({ ...form, deviceId: e.target.value })}>
            {devices.map((device) => (
              <option key={device.id} value={device.id}>
                {device.name} ({money(device.dailyRate)}/ngày)
              </option>
            ))}
          </select>
          <input
            placeholder="Tên khách"
            value={form.customerName}
            onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          />
          <span />
          <label>
            Từ ngày <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </label>
          <label>
            Đến ngày <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </label>
          <button type="submit">Tạo đơn</button>
        </form>
      </div>

      <div className="card">
        <div className="filter-row">
          <select value={filters.status} onChange={(e) => changeFilter("status", e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select value={filters.category} onChange={(e) => changeFilter("category", e.target.value)}>
            <option value="">Tất cả loại</option>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <label>
            Đang thuê vào ngày <input type="date" value={filters.date} onChange={(e) => changeFilter("date", e.target.value)} />
          </label>
          {filters.date && (
            <button type="button" className="secondary" onClick={() => changeFilter("date", "")}>
              Xoá ngày
            </button>
          )}
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Thiết bị</th>
              <th>Khách</th>
              <th>Thời gian</th>
              <th>Tiền thuê</th>
              <th>Cọc</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rentals.map((rental) => (
              <tr key={rental.id}>
                <td>{rental.id}</td>
                <td>{rental.device?.name} ({rental.device?.category})</td>
                <td>{rental.customerName}</td>
                <td>{rental.startDate} → {rental.endDate}</td>
                <td>{money(rental.rentalFee + rental.extensionFee)}</td>
                <td>{money(rental.deposit)}</td>
                <td>
                  {STATUS_LABELS[rental.status] || rental.status}
                  {rental.status === "RETURNED" && (
                    <div className="meta" style={{ marginBottom: 0 }}>
                      Hoàn: {money(rental.refundAmount)}
                      {rental.extraCharge > 0 ? ` · Thu thêm: ${money(rental.extraCharge)}` : ""}
                    </div>
                  )}
                </td>
                <td>
                  {rental.status === "RESERVED" && (
                    <button type="button" className="secondary" onClick={() => handlePickup(rental)}>
                      Nhận máy
                    </button>
                  )}
                  {(rental.status === "RESERVED" || rental.status === "PICKED_UP") && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setExtendTarget(rental);
                        setNewEndDate(rental.endDate);
                        setReturnTarget(null);
                      }}
                    >
                      Gia hạn
                    </button>
                  )}
                  {rental.status === "PICKED_UP" && (
                    <button
                      type="button"
                      onClick={() => {
                        setReturnTarget(rental);
                        setDamageFee("0");
                        setExtendTarget(null);
                      }}
                    >
                      Trả máy
                    </button>
                  )}
                  <button type="button" className="secondary" onClick={() => handleViewHistory(rental)}>
                    Lịch sử ({rental.extensionCount})
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {extendTarget && (
        <div className="card">
          <h3>Gia hạn đơn #{extendTarget.id} ({extendTarget.device?.name})</h3>
          <form className="filter-row" onSubmit={handleExtendSubmit}>
            <label>
              Ngày kết thúc mới (hiện tại: {extendTarget.endDate}){" "}
              <input type="date" value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)} />
            </label>
            <button type="submit">Xác nhận gia hạn</button>
            <button type="button" className="secondary" onClick={() => setExtendTarget(null)}>
              Đóng
            </button>
          </form>
        </div>
      )}

      {returnTarget && (
        <div className="card">
          <h3>Trả máy đơn #{returnTarget.id} ({returnTarget.device?.name})</h3>
          <form className="filter-row" onSubmit={handleReturnSubmit}>
            <label>
              Phí hư hỏng (VND){" "}
              <input type="number" min="0" value={damageFee} onChange={(e) => setDamageFee(e.target.value)} />
            </label>
            <button type="submit">Xác nhận trả máy</button>
            <button type="button" className="secondary" onClick={() => setReturnTarget(null)}>
              Đóng
            </button>
          </form>
        </div>
      )}

      {historyDetail && (
        <div className="card">
          <div className="filter-row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>
              Lịch sử gia hạn đơn #{historyDetail.rental.id} ({historyDetail.rental.customerName})
            </h3>
            <button type="button" className="secondary" onClick={() => setHistoryDetail(null)}>
              Đóng
            </button>
          </div>
          {historyDetail.history.length === 0 ? (
            <p>Đơn này chưa có lần gia hạn nào.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Lần</th>
                  <th>Ngày cũ</th>
                  <th>Ngày mới</th>
                  <th>Số ngày thêm</th>
                  <th>Phí gia hạn</th>
                  <th>Ngày thực hiện</th>
                </tr>
              </thead>
              <tbody>
                {historyDetail.history.map((item, idx) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td>{item.oldEndDate}</td>
                    <td>{item.newEndDate}</td>
                    <td>{item.addedDays}</td>
                    <td>{money(item.fee)}</td>
                    <td>{item.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="card">
        <h3>Báo cáo trả máy</h3>
        <form className="filter-row" onSubmit={handleRunReport}>
          <label>
            Từ ngày{" "}
            <input
              type="date"
              value={reportRange.from}
              onChange={(e) => setReportRange({ ...reportRange, from: e.target.value })}
            />
          </label>
          <label>
            Đến ngày{" "}
            <input
              type="date"
              value={reportRange.to}
              onChange={(e) => setReportRange({ ...reportRange, to: e.target.value })}
            />
          </label>
          <button type="submit">Xem báo cáo</button>
        </form>
        {reportData && (
          <div className="meta" style={{ marginBottom: 0 }}>
            Khoảng {reportData.from} → {reportData.to}: <strong>{reportData.returnedCount}</strong> đơn đã trả ·{" "}
            <strong>{reportData.lateCount}</strong> đơn trả trễ (<strong>{reportData.lateRate}%</strong>) · Doanh thu:{" "}
            <strong>{money(reportData.revenue)}</strong>
          </div>
        )}
      </div>
    </div>
  );
}
