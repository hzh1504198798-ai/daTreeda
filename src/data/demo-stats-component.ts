/**
 * Demo Component: NBS Statistics Explorer
 *
 * Demonstrates how a sandbox component uses the data.get() API to:
 * 1. Browse the NBS catalog tree
 * 2. Fetch indicators for a catalog
 * 3. Query statistical data points
 */
const NBS_STATS_COMPONENT_CODE = `
import React, { useState, useEffect } from 'react';

// Default export named "App" — required by the sandbox wrapper
export default function App({ bus, storage, data }) {
  const [catalog, setCatalog] = useState([]);
  const [selectedCatalog, setSelectedCatalog] = useState(null);
  const [indicators, setIndicators] = useState([]);
  const [dataPoints, setDataPoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [year, setYear] = useState('2023');

  // Load catalog tree on mount
  useEffect(() => {
    setLoading(true);
    data.get('/stats/catalog')
      .then((result) => {
        setCatalog(result.data || result || []);
        setLoading(false);
      })
      .catch((err) => {
        setError('Failed to load catalog: ' + err.message);
        setLoading(false);
      });
  }, []);

  // Load indicators when a catalog is selected
  function handleSelectCatalog(cid) {
    setSelectedCatalog(cid);
    setIndicators([]);
    setDataPoints([]);
    setLoading(true);
    data.get('/stats/indicators?cid=' + encodeURIComponent(cid))
      .then((result) => {
        setIndicators(result.data || []);
        setLoading(false);
      })
      .catch((err) => {
        setError('Failed to load indicators: ' + err.message);
        setLoading(false);
      });
  }

  // Fetch data when user clicks "Query"
  function handleQuery() {
    if (!selectedCatalog) return;
    setLoading(true);
    setError(null);
    data.post('/stats/query', { cid: selectedCatalog, year })
      .then((result) => {
        setDataPoints(result.data || []);
        setLoading(false);
        // Emit an event so other components know new data is available
        bus.emit('stats:data-loaded', {
          catalogId: selectedCatalog,
          year,
          count: (result.data || []).length,
        });
      })
      .catch((err) => {
        setError('Query failed: ' + err.message);
        setLoading(false);
      });
  }

  const containerStyle = {
    display: 'flex',
    height: '100%',
    fontFamily: 'system-ui, sans-serif',
    fontSize: '13px',
    backgroundColor: '#fafafa',
    overflow: 'hidden',
  };

  const sidebarStyle = {
    width: '40%',
    borderRight: '1px solid #e5e7eb',
    padding: '12px',
    overflow: 'auto',
    backgroundColor: '#fff',
  };

  const mainStyle = {
    flex: 1,
    padding: '12px',
    overflow: 'auto',
  };

  const itemStyle = (active) => ({
    padding: '6px 10px',
    cursor: 'pointer',
    borderRadius: '6px',
    marginBottom: '4px',
    backgroundColor: active ? '#dbeafe' : 'transparent',
    fontSize: '12px',
    transition: 'background-color 0.15s',
    wordBreak: 'break-all',
  });

  const btnStyle = {
    padding: '6px 16px',
    backgroundColor: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 600,
  };

  const tagStyle = {
    display: 'inline-block',
    padding: '2px 8px',
    backgroundColor: '#f3f4f6',
    borderRadius: '10px',
    fontSize: '11px',
    marginRight: '4px',
    marginBottom: '4px',
  };

  return React.createElement('div', { style: containerStyle },
    // Sidebar — Catalog tree
    React.createElement('div', { style: sidebarStyle },
      React.createElement('h3', { style: { margin: '0 0 8px 0', fontSize: '14px', fontWeight: 700 } }, 'NBS Data Catalog'),
      loading && !selectedCatalog && React.createElement('p', { style: { color: '#9ca3af' } }, 'Loading...'),
      error && React.createElement('p', { style: { color: '#ef4444', fontSize: '12px' } }, error),
      catalog.map((item) =>
        React.createElement('div', {
          key: item.id || item.cid,
          style: itemStyle(selectedCatalog === (item.cid || item.id)),
          onClick: () => handleSelectCatalog(item.cid || item.id),
        }, (item.name || item.id || 'Unknown'))
      )
    ),
    // Main area — Indicators + Data
    React.createElement('div', { style: mainStyle },
      selectedCatalog
        ? React.createElement('div', null,
            React.createElement('h3', { style: { margin: '0 0 8px 0', fontSize: '14px', fontWeight: 700 } },
              'Catalog: ' + (selectedCatalog || '')
            ),

            // Indicators
            indicators.length > 0 && React.createElement('div', { style: { marginBottom: '12px' } },
              React.createElement('h4', { style: { margin: '0 0 6px 0', fontSize: '12px', color: '#6b7280' } },
                'Indicators (' + indicators.length + ')'
              ),
              React.createElement('div', null,
                indicators.slice(0, 30).map((ind) =>
                  React.createElement('span', {
                    key: ind.code,
                    style: tagStyle,
                  }, (ind.name || ind.code))
                )
              )
            ),

            // Query controls
            React.createElement('div', { style: { marginTop: '12px', display: 'flex', gap: '8px', alignItems: 'center' } },
              React.createElement('input', {
                type: 'text',
                value: year,
                onChange: (e) => setYear(e.target.value),
                style: {
                  width: '80px',
                  padding: '4px 8px',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  fontSize: '12px',
                },
              }),
              React.createElement('button', { onClick: handleQuery, style: btnStyle, disabled: loading },
                loading ? 'Loading...' : 'Query Data'
              )
            ),

            // Data table
            dataPoints.length > 0 && React.createElement('div', { style: { marginTop: '12px' } },
              React.createElement('h4', { style: { margin: '0 0 6px 0', fontSize: '12px', color: '#6b7280' } },
                'Results (' + dataPoints.length + ')'
              ),
              React.createElement('div', { style: { maxHeight: '200px', overflow: 'auto', border: '1px solid #e5e7eb', borderRadius: '6px' } },
                React.createElement('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: '11px' } },
                  React.createElement('thead', null,
                    React.createElement('tr', { style: { backgroundColor: '#f9fafb' } },
                      React.createElement('th', { style: thStyle }, 'Indicator'),
                      React.createElement('th', { style: thStyle }, 'Value'),
                    )
                  ),
                  React.createElement('tbody', null,
                    dataPoints.slice(0, 50).map((dp, i) =>
                      React.createElement('tr', { key: i, style: { borderBottom: '1px solid #f3f4f6' } },
                        React.createElement('td', { style: tdStyle }, dp.name || dp.code || 'Unknown'),
                        React.createElement('td', { style: { ...tdStyle, textAlign: 'right', fontWeight: 600 } },
                          dp.value != null ? dp.value.toLocaleString() : '-'
                        )
                      )
                    )
                  )
                )
              )
            )
          )
        : React.createElement('p', { style: { color: '#9ca3af', textAlign: 'center', marginTop: '40px' } },
            'Select a catalog from the sidebar to explore data.'
          )
    )
  );
}

const thStyle = {
  padding: '6px 8px',
  textAlign: 'left',
  fontWeight: 600,
  fontSize: '11px',
  color: '#6b7280',
  borderBottom: '1px solid #e5e7eb',
};

const tdStyle = {
  padding: '5px 8px',
};
`;

export const NBS_STATS_DEMO = {
  name: 'NBS Statistics Explorer',
  description: 'Browse National Bureau of Statistics data — catalog tree, indicators, and time-series data points',
  code: NBS_STATS_COMPONENT_CODE,
  declaredEvents: ['stats:data-loaded'],
  subscribedEvents: [],
};
