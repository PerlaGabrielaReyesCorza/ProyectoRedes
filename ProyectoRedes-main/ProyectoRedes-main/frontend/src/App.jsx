import React, { useEffect, useState } from 'react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, registerables } from 'chart.js';
import './App.css';

ChartJS.register(...registerables);

function App() {
  const [datos, setDatos] = useState([]);

  const fetchDatos = () => {
    fetch('http://127.0.0.1:8000/api/datos')
      .then(res => res.json())
      .then(json => setDatos(json.data || []))
      .catch(err => console.error("Error API:", err));
  };

  useEffect(() => {
    fetchDatos();
    const intervalo = setInterval(fetchDatos, 5000);
    return () => clearInterval(intervalo);
  }, []);

  const datosUDP = datos.filter(d => d.origen === 'UDP');
  const datosTCP = datos.filter(d => d.origen === 'TCP');

  const obtenerContenido = (reg) => {
    if (!reg.contenido) return {};

    if (typeof reg.contenido === 'string') {
      try {
        return JSON.parse(reg.contenido);
      } catch {
        return {};
      }
    }

    if (reg.contenido.raw_data) {
      try {
        return JSON.parse(reg.contenido.raw_data);
      } catch {
        return reg.contenido;
      }
    }

    return reg.contenido;
  };

  const ventasPorMes = datosTCP.reduce((acc, reg) => {
    const contenido = obtenerContenido(reg);
    const fecha = contenido.order_purchase_timestamp;

    if (fecha) {
      const mesAnio = fecha.substring(0, 7);
      acc[mesAnio] = (acc[mesAnio] || 0) + 1;
    }

    return acc;
  }, {});

  const etiquetasMeses = Object.keys(ventasPorMes).sort();
  const valoresMensuales = etiquetasMeses.map(m => ventasPorMes[m]);

  const ventasData = {
    labels: etiquetasMeses,
    datasets: [
      {
        label: 'Órdenes por mes',
        data: valoresMensuales,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.15)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#2563eb'
      }
    ]
  };

  const estadosOrdenes = datosTCP.reduce((acc, reg) => {
    const contenido = obtenerContenido(reg);
    const estado = contenido.order_status;

    if (estado) {
      acc[estado] = (acc[estado] || 0) + 1;
    }

    return acc;
  }, {});

  const estadosData = {
    labels: Object.keys(estadosOrdenes),
    datasets: [
      {
        label: 'Cantidad de órdenes',
        data: Object.values(estadosOrdenes),
        backgroundColor: [
          '#22c55e',
          '#f97316',
          '#ef4444',
          '#3b82f6',
          '#a855f7',
          '#14b8a6'
        ],
        borderRadius: 10
      }
    ]
  };

  const categoriasProductos = datosTCP.reduce((acc, reg) => {
    const contenido = obtenerContenido(reg);
    const categoria = contenido.product_category_name;

    if (categoria) {
      acc[categoria] = (acc[categoria] || 0) + 1;
    }

    return acc;
  }, {});

  const categoriasOrdenadas = Object.entries(categoriasProductos)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const categoriasData = {
    labels: categoriasOrdenadas.map(item => item[0]),
    datasets: [
      {
        label: 'Categorías',
        data: categoriasOrdenadas.map(item => item[1]),
        backgroundColor: [
          '#2563eb',
          '#ec4899',
          '#f97316',
          '#22c55e',
          '#a855f7',
          '#14b8a6',
          '#facc15',
          '#ef4444',
          '#64748b',
          '#06b6d4'
        ],
        borderWidth: 2,
        borderColor: '#ffffff'
      }
    ]
  };

  const telemetriaData = {
    labels: datosUDP.slice(-20).map(d => new Date(d.fecha).toLocaleTimeString()),
    datasets: [
      {
        label: 'Temperatura °C',
        data: datosUDP.slice(-20).map(d => {
          const contenido = obtenerContenido(d);
          return contenido.temperatura || 0;
        }),
        borderColor: '#ec4899',
        backgroundColor: 'rgba(236, 72, 153, 0.15)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#ec4899'
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#334155',
          font: {
            size: 13,
            weight: 'bold'
          }
        }
      }
    },
    scales: {
      x: {
        ticks: {
          color: '#64748b'
        },
        grid: {
          color: 'rgba(148, 163, 184, 0.2)'
        }
      },
      y: {
        beginAtZero: true,
        ticks: {
          color: '#64748b'
        },
        grid: {
          color: 'rgba(148, 163, 184, 0.2)'
        }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: '#334155',
          font: {
            size: 12,
            weight: 'bold'
          }
        }
      }
    }
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <p className="dashboard-subtitle">Dashboard de monitoreo y análisis</p>
        <h1 className="dashboard-title">Sistema Distribuido & Telemetría</h1>
        <p className="dashboard-description">
          Visualización de datos recibidos por TCP y UDP desde el servidor hacia la API.
        </p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total registros</span>
          <h2>{datos.length}</h2>
        </div>

        <div className="stat-card">
          <span>Registros TCP</span>
          <h2>{datosTCP.length}</h2>
        </div>

        <div className="stat-card">
          <span>Registros UDP</span>
          <h2>{datosUDP.length}</h2>
        </div>

        <div className="stat-card">
          <span>Actualización</span>
          <h2>5s</h2>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Telemetría en Tiempo Real</h3>
          <p>Temperatura recibida desde sensores UDP.</p>
          <div className="chart-box">
            <Line data={telemetriaData} options={chartOptions} />
          </div>
        </div>

        <div className="chart-card">
          <h3>Ventas por Mes</h3>
          <p>Tendencia histórica de órdenes del dataset Olist.</p>
          <div className="chart-box">
            <Line data={ventasData} options={chartOptions} />
          </div>
        </div>

        <div className="chart-card">
          <h3>Estados de Órdenes</h3>
          <p>Distribución logística de las órdenes recibidas.</p>
          <div className="chart-box">
            <Bar data={estadosData} options={chartOptions} />
          </div>
        </div>

        <div className="chart-card">
          <h3>Top 10 Categorías</h3>
          <p>Categorías de productos con mayor presencia.</p>
          <div className="chart-box">
            <Doughnut data={categoriasData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      <h3 className="table-section-title">Registro General de Operaciones</h3>

      <div className="table-container">
        <table className="data-table">
          <thead className="table-header">
            <tr>
              <th>ID</th>
              <th>Origen</th>
              <th>IP Cliente</th>
              <th>Fecha Registro</th>
              <th>Datos Recibidos</th>
            </tr>
          </thead>

          <tbody>
            {datos.slice().reverse().map(reg => (
              <tr key={reg.id} className="table-row">
                <td className="table-cell">{reg.id}</td>

                <td className="table-cell">
                  <span className={`badge ${reg.origen === 'TCP' ? 'badge-tcp' : 'badge-udp'}`}>
                    {reg.origen}
                  </span>
                </td>

                <td className="table-cell">{reg.cliente_info}</td>

                <td className="table-cell">
                  {new Date(reg.fecha).toLocaleString()}
                </td>

                <td className="table-cell json-content">
                  {JSON.stringify(reg.contenido)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;