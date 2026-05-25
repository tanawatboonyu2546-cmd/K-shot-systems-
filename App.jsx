import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

// INSTALL PACKAGE:
// npm install recharts

export default function KShotDashboard() {
  const [user, setUser] = useState(null);
  const machines = [
    { mc: 'I1', machine: 'RBM01#1' },
    { mc: 'I2', machine: 'RBM01#2' },
    { mc: 'I3', machine: 'RBM02#1' },
    { mc: 'I4', machine: 'RBM02#2' },
  ];

  const controlTypes = [
    {
      name: 'Blade Cut Runner Control',
      limit: 900,
      color: 'bg-blue-100 text-blue-700',
    },
    {
      name: 'Blade Cut Gate Control',
      limit: 900,
      color: 'bg-indigo-100 text-indigo-700',
    },
    {
      name: 'Blade R-Cut Control',
      limit: 60,
      color: 'bg-yellow-100 text-yellow-700',
    },
    {
      name: 'Bottom Plate Control',
      limit: 60,
      color: 'bg-orange-100 text-orange-700',
      checkpoints: '20K / 40K = Move, 60K = Change',
    },
  ];

  const initialRecords = [
    {
      date: '2026-05-25',
      shift: 'A',
      machine: 'RBM01#1',
      control: 'Blade Cut Runner Control',
      limit: 900,
      kshot: 520,
      status: 'Running',
    },
  ];

  const [records, setRecords] = useState(() => {
    const saved = localStorage.getItem('kshot-records');
    return saved ? JSON.parse(saved) : initialRecords;
  });

  const [search, setSearch] = useState('');
  const [selectedShift, setSelectedShift] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [formData, setFormData] = useState({
    date: '',
    shift: 'A',
    machine: 'RBM01#1',
    control: 'Blade Cut Runner Control',
    kshot: '',
    remark: '',
  });

  useEffect(() => {
    localStorage.setItem('kshot-records', JSON.stringify(records));
  }, [records]);

  const getStatus = (control, kshot) => {
    const shot = Number(kshot);

    if (control === 'Bottom Plate Control') {
      if (shot >= 60) return 'Change Bottom Plate';
      if (shot >= 40) return 'Move Bottom Plate (40K)';
      if (shot >= 20) return 'Move Bottom Plate (20K)';
    }

    return 'Running';
  };

  const handleSave = () => {
    if (!formData.date || !formData.kshot) {
      alert('Please input Date and K-Shot');
      return;
    }

    const selectedControl = controlTypes.find(
      (item) => item.name === formData.control
    );

    const newRecord = {
      date: formData.date,
      shift: formData.shift,
      machine: formData.machine,
      control: formData.control,
      limit: selectedControl?.limit || 0,
      kshot: Number(formData.kshot),
      status: getStatus(formData.control, formData.kshot),
      remark: formData.remark,
    };

    setRecords([newRecord, ...records]);

    setFormData({
      date: '',
      shift: 'A',
      machine: 'RBM01#1',
      control: 'Blade Cut Runner Control',
      kshot: '',
      remark: '',
    });
  };

  const handleReset = (index) => {
    const confirmReset = window.confirm(
      'Confirm reset after changing part?'
    );

    if (!confirmReset) return;

    const updated = [...records];

    updated[index] = {
      ...updated[index],
      kshot: 0,
      status: 'Reset Complete',
      resetAt: new Date().toLocaleString(),
    };

    setRecords(updated);
  };

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const matchSearch = item.machine
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchShift =
        selectedShift === 'All' || item.shift === selectedShift;

      const itemDate = new Date(item.date);

      const matchFrom = fromDate
        ? itemDate >= new Date(fromDate)
        : true;

      const matchTo = toDate
        ? itemDate <= new Date(toDate)
        : true;

      return matchSearch && matchShift && matchFrom && matchTo;
    });
  }, [records, search, selectedShift, fromDate, toDate]);

  const exportCSV = () => {
    const headers = [
      'Date',
      'Shift',
      'Machine',
      'Control',
      'Limit',
      'KShot',
      'Status',
    ];

    const rows = filteredRecords.map((item) => [
      item.date,
      item.shift,
      item.machine,
      item.control,
      item.limit,
      item.kshot,
      item.status,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'kshot-report.csv';
    link.click();
  };

  const totalToday = records.reduce(
    (sum, item) => sum + Number(item.kshot),
    0
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-xl p-8 w-full max-w-md">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">
            K-Shot Login
          </h1>
          <p className="text-slate-500 mb-6">
            Production Monitoring System
          </p>

          <div className="space-y-4">
            <input
              placeholder="Username"
              className="w-full border rounded-2xl px-4 py-3"
            />

            <input
              type="password"
              placeholder="Password"
              className="w-full border rounded-2xl px-4 py-3"
            />

            <select
              className="w-full border rounded-2xl px-4 py-3"
              onChange={(e) =>
                setUser({
                  name: 'Operator',
                  role: e.target.value,
                })
              }
            >
              <option>Select Role</option>
              <option value="Admin">Admin</option>
              <option value="Operator">Operator</option>
              <option value="Engineer">Engineer</option>
            </select>
          </div>
        </div>
      </div>
    );
  }

  const machineChartData = machines.map((machine) => {
    const machineRecords = records.filter(
      (item) => item.machine === machine.machine
    );

    return {
      machine: machine.machine,
      runner: machineRecords
        .filter((item) => item.control === 'Blade Cut Runner Control')
        .reduce((sum, item) => sum + Number(item.kshot), 0),
      gate: machineRecords
        .filter((item) => item.control === 'Blade Cut Gate Control')
        .reduce((sum, item) => sum + Number(item.kshot), 0),
      rcut: machineRecords
        .filter((item) => item.control === 'Blade R-Cut Control')
        .reduce((sum, item) => sum + Number(item.kshot), 0),
      bottom: machineRecords
        .filter((item) => item.control === 'Bottom Plate Control')
        .reduce((sum, item) => sum + Number(item.kshot), 0),
    };
  });

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm flex flex-col lg:flex-row justify-between gap-4">
          <div className="absolute top-4 right-4">
            <span className="bg-slate-800 text-white px-4 py-2 rounded-2xl text-sm">
              {user.role}
            </span>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              K-Shot Management System
            </h1>
            <p className="text-slate-500 mt-2">
              Production Monitoring Dashboard
            </p>
          </div>

          <div className="bg-blue-600 text-white rounded-3xl px-6 py-4 min-w-[220px]">
            <p className="text-sm opacity-80">Total K-Shot Today</p>
            <h2 className="text-4xl font-bold mt-2">{totalToday}</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {controlTypes.map((item) => (
            <div
              key={item.name}
              className="bg-white rounded-3xl p-5 shadow-sm"
            >
              <div className="flex justify-between items-start gap-3">
                <div>
                  <p className="font-semibold text-slate-700 leading-snug">
                    {item.name}
                  </p>

                  <h3 className="text-3xl font-bold mt-4 text-slate-800">
                    {item.limit}K
                  </h3>

                  {item.checkpoints && (
                    <p className="text-xs text-slate-500 mt-2">
                      {item.checkpoints}
                    </p>
                  )}
                </div>

                <span className={`text-xs px-3 py-1 rounded-xl ${item.color}`}>
                  Active
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-800">
              Dashboard Analytics
            </h2>

            <button
              onClick={exportCSV}
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-3 rounded-2xl font-semibold"
            >
              Export CSV
            </button>
          </div>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={machineChartData}>
                <XAxis dataKey="machine" />
                <YAxis />
                <Tooltip formatter={(value) => [`${value} K-Shot`, 'Current']} />
                <Bar
                  dataKey="runner"
                  name="Runner"
                  fill="#2563eb"
                  label={{ position: 'top', formatter: (value) => `${value}K` }}
                />
                <Bar
                  dataKey="gate"
                  name="Gate"
                  fill="#7c3aed"
                  label={{ position: 'top', formatter: (value) => `${value}K` }}
                />
                <Bar
                  dataKey="rcut"
                  name="R-Cut"
                  fill="#f59e0b"
                  label={{ position: 'top', formatter: (value) => `${value}K` }}
                />
                <Bar
                  dataKey="bottom"
                  name="Bottom Plate"
                  fill="#ef4444"
                  label={{ position: 'top', formatter: (value) => `${value}K` }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">
              Input K-Shot
            </h2>

            <div className="space-y-4">
              <input
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                className="w-full border rounded-2xl px-4 py-3"
              />

              <select
                value={formData.shift}
                onChange={(e) =>
                  setFormData({ ...formData, shift: e.target.value })
                }
                className="w-full border rounded-2xl px-4 py-3"
              >
                <option value="A">Shift A</option>
                <option value="B">Shift B</option>
                <option value="C">Shift C</option>
              </select>

              <select
                value={formData.machine}
                onChange={(e) =>
                  setFormData({ ...formData, machine: e.target.value })
                }
                className="w-full border rounded-2xl px-4 py-3"
              >
                {machines.map((item) => (
                  <option key={item.machine} value={item.machine}>
                    {item.mc} - {item.machine}
                  </option>
                ))}
              </select>

              <select
                value={formData.control}
                onChange={(e) =>
                  setFormData({ ...formData, control: e.target.value })
                }
                className="w-full border rounded-2xl px-4 py-3"
              >
                {controlTypes.map((item) => (
                  <option key={item.name}>{item.name}</option>
                ))}
              </select>

              <input
                type="number"
                placeholder="Input K-Shot"
                value={formData.kshot}
                onChange={(e) =>
                  setFormData({ ...formData, kshot: e.target.value })
                }
                className="w-full border rounded-2xl px-4 py-3"
              />

              <textarea
                rows={4}
                placeholder="Remark"
                value={formData.remark}
                onChange={(e) =>
                  setFormData({ ...formData, remark: e.target.value })
                }
                className="w-full border rounded-2xl px-4 py-3"
              />

              <button
                onClick={handleSave}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-bold"
              >
                SAVE RECORD
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm lg:col-span-2 overflow-auto">
            <div className="flex flex-wrap gap-3 items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-800">
                Production History
              </h2>

              <div className="flex flex-wrap gap-3">
                <input
                  placeholder="Search Machine"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="border rounded-2xl px-4 py-2"
                />

                <select
                  value={selectedShift}
                  onChange={(e) => setSelectedShift(e.target.value)}
                  className="border rounded-2xl px-4 py-2"
                >
                  <option value="All">All Shift</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                </select>

                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="border rounded-2xl px-4 py-2"
                />

                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="border rounded-2xl px-4 py-2"
                />
              </div>
            </div>

            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-slate-500 text-left">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Shift</th>
                  <th className="pb-3">Machine</th>
                  <th className="pb-3">Control</th>
                  <th className="pb-3">Limit</th>
                  <th className="pb-3">K-Shot</th>
                  <th className="pb-3">Remaining</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((item, index) => {
                  const remaining = Math.max(
                    Number(item.limit) - Number(item.kshot),
                    0
                  );

                  return (
                    <tr
                      key={index}
                      className="border-b hover:bg-slate-50"
                    >
                      <td className="py-4">{item.date}</td>
                      <td className="py-4">{item.shift}</td>
                      <td className="py-4 font-medium">{item.machine}</td>
                      <td className="py-4">{item.control}</td>
                      <td className="py-4 text-red-600 font-semibold">
                        {item.limit}K
                      </td>
                      <td className="py-4 text-blue-600 font-bold">
                        {item.kshot}K
                      </td>
                      <td className="py-4 font-bold">{remaining}K</td>
                      <td className="py-4">
                        <span
                          className={`px-3 py-1 rounded-xl text-xs font-medium ${
                            item.status.includes('Change')
                              ? 'bg-red-100 text-red-700'
                              : item.status.includes('Move')
                              ? 'bg-orange-100 text-orange-700'
                              : item.status.includes('Reset')
                              ? 'bg-green-100 text-green-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-4">
                        <button
                          onClick={() => handleReset(index)}
                          className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-xl text-xs"
                        >
                          RESET
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
