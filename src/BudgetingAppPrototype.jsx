import React, { useEffect, useState } from "react";

// BudgetingAppPrototype.jsx
// Single-file React component prototype. Uses Tailwind CSS classes for styling.
// Persist data to localStorage so data survives page reloads / phone off.

const ICONS = ["🛒", "☕", "🍔", "🚕", "💡", "🏠", "🎮", "💊", "📚", "🎁"];

function fmtDateISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function parseISO(s) {
  return new Date(s + "T00:00:00");
}

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function daysBetween(a, b) {
  const ms = startOfDay(b) - startOfDay(a);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export default function BudgetingAppPrototype() {
  const [initialAmount, setInitialAmount] = useState(1000);
  const [currency, setCurrency] = useState("$");
  const [entriesByDate, setEntriesByDate] = useState({});
  const [selectedDateISO, setSelectedDateISO] = useState(fmtDateISO(new Date()));
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [editingDate, setEditingDate] = useState(null);
  const [editInitialModal, setEditInitialModal] = useState(false);

  // temp form state for adding/editing
  const emptyLine = () => ({ icon: ICONS[0], desc: "", amount: "" });
  const [formLines, setFormLines] = useState([emptyLine()]);

  // load from localStorage
  useEffect(() => {
    const raw = localStorage.getItem("budget_app_data_v1");
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.initialAmount != null) setInitialAmount(parsed.initialAmount);
        if (parsed.currency) setCurrency(parsed.currency);
        if (parsed.entriesByDate) setEntriesByDate(parsed.entriesByDate);
      } catch (e) {
        console.warn("Failed to parse storage", e);
      }
    }
  }, []);

  useEffect(() => {
    const payload = { initialAmount, currency, entriesByDate };
    localStorage.setItem("budget_app_data_v1", JSON.stringify(payload));
  }, [initialAmount, currency, entriesByDate]);

  const today = startOfDay(new Date());

  function totalSpentInRange(daysBack = 7) {
    let total = 0;
    for (let i = 0; i < daysBack; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = fmtDateISO(d);
      const arr = entriesByDate[iso] || [];
      for (const it of arr) total += Number(it.amount || 0);
    }
    return total;
  }

  function lastNDaysList(n = 7) {
    const list = [];
    for (let i = 0; i < n; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = fmtDateISO(d);
      const arr = entriesByDate[iso] || [];
      const sum = arr.reduce((s, it) => s + Number(it.amount || 0), 0);
      list.push({ date: d, iso, sum });
    }
    return list.reverse(); // earliest first
  }

  function addLinesToDate(dateISO, lines) {
    const cleaned = lines
      .map((l) => ({ ...l, amount: Number(l.amount || 0) }))
      .filter((l) => l.amount !== 0 || l.desc.trim());
    if (cleaned.length === 0) return;
    setEntriesByDate((prev) => {
      const next = { ...prev };
      next[dateISO] = [...(next[dateISO] || []), ...cleaned];
      return next;
    });
  }

  function overwriteDate(dateISO, lines) {
    const cleaned = lines.map((l) => ({ ...l, amount: Number(l.amount || 0) }));
    setEntriesByDate((prev) => ({ ...prev, [dateISO]: cleaned }));
  }

  function handleSaveAdd() {
    addLinesToDate(selectedDateISO, formLines);
    setFormLines([emptyLine()]);
    setShowAddPanel(false);
  }

  function handleOpenAdd(dateISO = selectedDateISO) {
    setSelectedDateISO(dateISO);
    setShowAddPanel(true);
    setEditingDate(null);
    setFormLines([emptyLine()]);
  }

  function handleOpenEdit(dateISO) {
    setSelectedDateISO(dateISO);
    setEditingDate(dateISO);
    setFormLines((entriesByDate[dateISO] || []).map((it) => ({ icon: it.icon || ICONS[0], desc: it.desc || "", amount: String(it.amount || "") })));
    setShowAddPanel(true);
  }

  function handleToggleDay(dayISO) {
    setSelectedDateISO(dayISO);
  }

  function removeEntry(dateISO, idx) {
    const arr = (entriesByDate[dateISO] || []).slice();
    arr.splice(idx, 1);
    setEntriesByDate((prev) => ({ ...prev, [dateISO]: arr }));
  }

  function calendarDaysForMonth(year, month) {
    // returns array of {date: Date, iso, inMonth}
    const first = new Date(year, month, 1);
    const startWeekDay = first.getDay(); // 0 Sun .. 6 Sat (we'll render Sun..Sat)
    const days = [];
    // start from the Sunday before (or same day)
    const start = new Date(year, month, 1 - startWeekDay);
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push({ date: d, iso: fmtDateISO(d), inMonth: d.getMonth() === month });
    }
    return days;
  }

  // small helpers
  function formatShortDate(d) {
    return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  // compute totals
  const weekSpent = totalSpentInRange(7);
  const remaining = initialAmount - weekSpent;

  // calendar current month state
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());

  useEffect(() => {
    // keep calendar synced to selected date when changed externally
    const sd = parseISO(selectedDateISO);
    setCalYear(sd.getFullYear());
    setCalMonth(sd.getMonth());
  }, [selectedDateISO]);

  // UI
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-md p-4">
        {/* Top line: initial amount (clickable) and currency */}
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-gray-500">Starting amount</div>
            <button
              className="mt-1 inline-flex items-center px-3 py-2 border rounded-lg bg-gray-100"
              onClick={() => setEditInitialModal(true)}
            >
              <span className="text-xl font-semibold">{currency}{initialAmount.toLocaleString()}</span>
            </button>
            <div className="text-xs text-gray-400 mt-1">Click to edit starting amount</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Spent (last 7 days)</div>
            <div className="text-xl font-semibold mt-1">{currency}{weekSpent.toLocaleString()}</div>
            <div className="text-xs text-gray-400">Remaining after week: {currency}{remaining.toLocaleString()}</div>
          </div>
        </div>

        {/* Last 7 days breakdown lines */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Last 7 days</h3>
            <button className="px-3 py-1 bg-green-100 rounded" onClick={() => handleOpenAdd(fmtDateISO(new Date()))}>+ Add</button>
          </div>
          <div className="mt-2 space-y-1">
            {lastNDaysList(7).map((item) => (
              <div key={item.iso} className="flex items-center justify-between p-2 rounded hover:bg-gray-50">
                <div className="text-sm">
                  {formatShortDate(item.date)} - <span className="font-medium">{currency}{item.sum.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button className="text-xs px-2 py-1 border rounded" onClick={() => handleOpenEdit(item.iso)}>Edit</button>
                  <button className="text-xs px-2 py-1 border rounded" onClick={() => handleOpenAdd(item.iso)}>+Line</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Calendar */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">{new Date(calYear, calMonth).toLocaleString(undefined, { month: 'long' })}</div>
              <div className="text-xs text-gray-400">{calYear}</div>
            </div>
            <div className="flex gap-2">
              <button className="px-2 py-1 border rounded" onClick={() => { const next = new Date(calYear, calMonth - 1, 1); setCalYear(next.getFullYear()); setCalMonth(next.getMonth()); }}>Prev</button>
              <button className="px-2 py-1 border rounded" onClick={() => { const next = new Date(calYear, calMonth + 1, 1); setCalYear(next.getFullYear()); setCalMonth(next.getMonth()); }}>Next</button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mt-3 text-center text-xs">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
              <div key={d} className="font-semibold text-gray-600">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 mt-2">
            {calendarDaysForMonth(calYear, calMonth).map((cell) => {
              const hasEntries = (entriesByDate[cell.iso] || []).length > 0;
              const isSelected = cell.iso === selectedDateISO;
              return (
                <button
                  key={cell.iso}
                  onClick={() => { handleToggleDay(cell.iso); }}
                  className={`p-2 h-14 flex flex-col items-center justify-center rounded ${cell.inMonth ? 'bg-white' : 'bg-gray-50'} ${isSelected ? 'ring-2 ring-indigo-300' : ''}`}
                >
                  <div className="text-sm">{cell.date.getDate()}</div>
                  <div className="text-xs mt-1">{hasEntries ? '●' : ''}</div>
                </button>
              );
            })}
          </div>

          {/* Day detail */}
          <div className="mt-4 bg-gray-50 p-3 rounded">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">Selected day</div>
                <div className="font-semibold">{selectedDateISO} ({new Date(selectedDateISO).toLocaleDateString()})</div>
              </div>
              <div className="flex gap-2">
                <button className="px-3 py-1 border rounded" onClick={() => handleOpenAdd(selectedDateISO)}>+ Add line</button>
                <button className="px-3 py-1 border rounded" onClick={() => handleOpenEdit(selectedDateISO)}>Edit day</button>
              </div>
            </div>

            <div className="mt-3">
              {(entriesByDate[selectedDateISO] || []).length === 0 ? (
                <div className="text-sm text-gray-400">No items for this day</div>
              ) : (
                <div className="space-y-2">
                  {(entriesByDate[selectedDateISO] || []).map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-white rounded">
                      <div className="flex items-center gap-3">
                        <div className="text-xl">{it.icon}</div>
                        <div>
                          <div className="text-sm">{it.desc || 'No description'}</div>
                          <div className="text-xs text-gray-400">{it.amount}</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button className="px-2 py-1 border rounded" onClick={() => {
                          // quick edit: prefills form with this single line for inline editing
                          setFormLines([{ icon: it.icon || ICONS[0], desc: it.desc || '', amount: String(it.amount || '') }]);
                          setEditingDate(selectedDateISO);
                          setShowAddPanel(true);
                        }}>Edit</button>
                        <button className="px-2 py-1 border rounded" onClick={() => removeEntry(selectedDateISO, idx)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Add / Edit sliding panel */}
        {showAddPanel && (
          <div className="fixed inset-0 flex items-end justify-center p-4 pointer-events-none">
            <div className="w-full max-w-3xl pointer-events-auto bg-white rounded-t-2xl shadow-lg p-4">
              <div className="flex items-center justify-between">
                <div className="font-semibold">{editingDate ? 'Edit day' : 'Add items'} - {selectedDateISO}</div>
                <div className="flex gap-2">
                  <button className="px-3 py-1 border rounded" onClick={() => { setShowAddPanel(false); setFormLines([emptyLine()]); }}>Close</button>
                  <button className="px-3 py-1 bg-indigo-600 text-white rounded" onClick={() => {
                    if (editingDate) overwriteDate(selectedDateISO, formLines.map(l => ({ ...l, amount: Number(l.amount || 0) })))
                    else addLinesToDate(selectedDateISO, formLines);
                    setShowAddPanel(false);
                    setFormLines([emptyLine()]);
                  }}>Save</button>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {formLines.map((line, idx) => (
                  <div key={idx} className="p-2 border rounded">
                    <div className="flex gap-2 items-center">
                      <select value={line.icon} onChange={(e) => { const val = e.target.value; setFormLines(prev => { const copy = [...prev]; copy[idx] = { ...copy[idx], icon: val }; return copy; }); }} className="p-1 rounded">
                        {ICONS.map(ic => <option key={ic} value={ic}>{ic}</option>)}
                      </select>
                      <input placeholder="Description" value={line.desc} onChange={(e) => { const v = e.target.value; setFormLines(prev => { const copy = [...prev]; copy[idx] = { ...copy[idx], desc: v }; return copy; }); }} className="flex-1 p-1 rounded border" />
                      <input placeholder="Amount" type="number" value={line.amount} onChange={(e) => { const v = e.target.value; setFormLines(prev => { const copy = [...prev]; copy[idx] = { ...copy[idx], amount: v }; return copy; }); }} className="w-28 p-1 rounded border" />
                      <div className="flex gap-1">
                        <button className="px-2 py-1 border rounded" onClick={() => setFormLines(prev => { const copy = [...prev]; copy.splice(idx, 1); return copy.length ? copy : [emptyLine()]; })}>−</button>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex gap-2">
                  <button className="px-3 py-1 border rounded" onClick={() => setFormLines(prev => [...prev, emptyLine()])}>+ Add line</button>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* Edit initial amount modal */}
        {editInitialModal && (
          <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg p-4 w-full max-w-md">
              <h3 className="font-semibold">Edit starting amount</h3>
              <div className="mt-3">
                <div className="text-sm text-gray-500">Current</div>
                <div className="font-medium text-lg">{currency}{initialAmount.toLocaleString()}</div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 items-center">
                <select className="p-2 border rounded" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {['$', '€', '£', 'BGN', 'USD', 'EUR'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select className="p-2 border rounded" id="op">
                  <option value="set">Set</option>
                  <option value="add">+</option>
                  <option value="sub">-</option>
                </select>
                <input id="val" className="p-2 border rounded" type="number" placeholder="Amount" />
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button className="px-3 py-1 border rounded" onClick={() => setEditInitialModal(false)}>Cancel</button>
                <button className="px-3 py-1 bg-indigo-600 text-white rounded" onClick={() => {
                  const op = document.getElementById('op').value;
                  const val = Number(document.getElementById('val').value || 0);
                  if (op === 'set') setInitialAmount(val);
                  else if (op === 'add') setInitialAmount(prev => prev + val);
                  else if (op === 'sub') setInitialAmount(prev => prev - val);
                  setEditInitialModal(false);
                }}>Apply</button>
              </div>
            </div>
          </div>
        )}

      </div>

      <div className="max-w-3xl mx-auto text-sm text-gray-500 mt-3">Prototype: data is stored locally in your browser (localStorage). Use the Add buttons to create items. Click days to view & edit.</div>
    </div>
  );
}
