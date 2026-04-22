import React, { useState, useEffect } from "react";
import "./App.css";
import {
  BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie
} from "recharts";

/* ---------------- DATA ---------------- */
const generateData = () => {
  const data = [];
  const locations = ["Main St", "Park Ave", "Highway 101", "Downtown", "Suburb Rd"];

  for (let day = 1; day <= 30; day++) {
    for (let hour = 0; hour < 24; hour++) {
      locations.forEach(loc => {
        const vehicles = Math.floor(100 + Math.random() * 300);
        const speed = Math.max(20, 80 - vehicles / 5 + Math.random() * 10);

        const congestion =
          vehicles > 350 ? "High" :
            vehicles > 200 ? "Medium" : "Low";

        data.push({
          day,
          hour,
          location: loc,
          vehicles,
          speed: Math.round(speed),
          congestion,
          roadType: loc.includes("Highway") ? "Highway" : "Local",
          weather: ["Clear", "Rainy"][Math.floor(Math.random() * 2)]
        });
      });
    }
  }
  return data;
};

/* ---------------- OLAP ---------------- */
const rollUp = (data) => {
  const grouped = {};
  data.forEach(d => {
    if (!grouped[d.day]) grouped[d.day] = { day: d.day, total: 0, count: 0 };
    grouped[d.day].total += d.vehicles;
    grouped[d.day].count++;
  });

  return Object.values(grouped).map(g => ({
    day: g.day,
    avgVehicles: Math.round(g.total / g.count)
  }));
};

const drillDown = (data, location, day) =>
  data.filter(d => d.location === location && d.day === parseInt(day));

const sliceData = (data) =>
  data.filter(d => d.roadType === "Highway");

const diceData = (data) =>
  data.filter(d => d.roadType === "Highway" && d.weather === "Clear");

/* ---------------- CLUSTER ---------------- */
const clusterData = (data) => {
  const grouped = {};

  data.forEach(d => {
    if (!grouped[d.location]) {
      grouped[d.location] = { location: d.location, v: 0, s: 0, c: 0 };
    }
    grouped[d.location].v += d.vehicles;
    grouped[d.location].s += d.speed;
    grouped[d.location].c++;
  });

  return Object.values(grouped).map(g => {
    const avg = g.v / g.c;
    return {
      location: g.location,
      avgVehicles: avg,
      avgSpeed: g.s / g.c,
      cluster:
        avg > 300 ? "High" :
          avg > 200 ? "Medium" : "Low"
    };
  });
};

/* ---------------- MAIN ---------------- */
export default function App() {
  const [data, setData] = useState([]);
  const [tab, setTab] = useState("dashboard");
  const [location, setLocation] = useState("Main St");
  const [day, setDay] = useState(10);

  useEffect(() => {
    setData(generateData());
  }, []);

  const daily = rollUp(data);
  const drill = drillDown(data, location, day);
  const slice = sliceData(data);
  const dice = diceData(data);
  const clusters = clusterData(data);
  const COLORS = ["#ef4444", "#f59e0b", "#10b981"]; // Red, Yellow, Green

  return (
    <div className="container">
      <h2 className="title">Smart Traffic Analysis System</h2>

      {/* Tabs */}
      <div className="tabs">
        {["dashboard", "olap", "cluster"].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`tab-btn ${tab === t ? "active" : ""}`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* DASHBOARD */}
      {tab === "dashboard" && (
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="avgVehicles" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* OLAP */}
      {tab === "olap" && (
        <>
          <div className="controls">
            <select value={location} onChange={e => setLocation(e.target.value)}>
              {["Main St", "Park Ave", "Highway 101", "Downtown", "Suburb Rd"].map(l => (
                <option key={l}>{l}</option>
              ))}
            </select>

            <input
              type="number"
              value={day}
              onChange={e => setDay(e.target.value)}
            />
          </div>

          <h4>Drill Down</h4>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={drill}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Line dataKey="vehicles" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <h4>Slice (Highway)</h4>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart>
                <XAxis dataKey="vehicles" />
                <YAxis dataKey="speed" />
                <Tooltip />
                <Scatter data={slice} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <h4>Dice (Highway + Clear)</h4>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dice.slice(0, 50)}>
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="vehicles" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* CLUSTER */}
      {tab === "cluster" && (
        <>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart>
                <XAxis dataKey="avgVehicles" />
                <YAxis dataKey="avgSpeed" />
                <Tooltip />
                <Scatter data={clusters}>
                  {clusters.map((c, i) => (
                    <Cell key={i} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  dataKey="value"
                  data={[
                    { name: "High", value: clusters.filter(c => c.cluster === "High").length },
                    { name: "Medium", value: clusters.filter(c => c.cluster === "Medium").length },
                    { name: "Low", value: clusters.filter(c => c.cluster === "Low").length }
                  ]}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {[0, 1, 2].map((index) => (
                    <Cell key={index} fill={COLORS[index]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}