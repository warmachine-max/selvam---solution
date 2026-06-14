import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

const Dashboard = () => {
  const [complaints, setComplaints] = useState([]);
  const [allocation, setAllocation] = useState({ engineer: '', status: 'Assigned' });
  const [selectedId, setSelectedId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // --- NEW: ROLE SELECTION SIMULATION ---
  const [currentUserRole, setCurrentUserRole] = useState('Admin'); // 'Admin', 'Arun', 'Suresh'

  // --- NEW: SEARCH INPUT STATE ---
  const [searchQuery, setSearchQuery] = useState('');

  // --- SORTING STATE ---
  const [sortConfig, setSortConfig] = useState({ field: null, direction: 'asc' });

  const [customerForm, setCustomerForm] = useState({
    customerName: '',
    phoneNumber: '',
    area: '',
    productType: '',
    productModel: '',
    problem: ''
  });

  useEffect(() => {
    fetch('http://localhost:5000/api/complaints')
      .then((res) => res.json())
      .then((resData) => {
        if (resData.success) setComplaints(resData.data);
      })
      .catch((err) => console.error('Error fetching complaints:', err));

    socket.on('new_complaint_received', (newComplaint) => {
      setComplaints((prevComplaints) => [newComplaint, ...prevComplaints]);
    });

    socket.on('complaint_updated', (updatedComplaint) => {
      setComplaints((prevComplaints) =>
        prevComplaints.map((item) => (item._id === updatedComplaint._id ? updatedComplaint : item))
      );
    });

    return () => {
      socket.off('new_complaint_received');
      socket.off('complaint_updated');
    };
  }, []);

  const handleCustomerSubmit = (e) => {
    e.preventDefault();
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].substring(0, 5);

    const payload = { ...customerForm, date: dateStr, time: timeStr };

    fetch('http://localhost:5000/api/complaints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then((res) => res.json())
      .then((resData) => {
        if (resData.success) {
          setCustomerForm({ customerName: '', phoneNumber: '', area: '', productType: '', productModel: '', problem: '' });
          setIsFormOpen(false);
        }
      })
      .catch((err) => console.error(err));
  };

  const handleUpdate = (e, id) => {
    e.preventDefault();
    if (!allocation.engineer) return alert("Please enter an engineer name");

    socket.emit('update_allocation_via_socket', {
      id,
      allottedEngineer: allocation.engineer,
      callStatus: allocation.status
    });

    setSelectedId(null);
    setAllocation({ engineer: '', status: 'Assigned' });
  };

  // --- SECURED WORKER RESOLVE CONTROLLER ---
  const handleQuickResolve = (item) => {
    // Check if the current user profile matches the assigned profile
    if (currentUserRole !== 'Admin' && item.allottedEngineer.toLowerCase() !== currentUserRole.toLowerCase()) {
      return alert(`Access Denied! You are logged in as ${currentUserRole}. Only ${item.allottedEngineer} can resolve this query.`);
    }

    socket.emit('update_allocation_via_socket', {
      id: item._id,
      allottedEngineer: item.allottedEngineer,
      callStatus: 'Resolved'
    });
  };

  const requestSort = (field) => {
    let direction = 'asc';
    if (sortConfig.field === field && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ field, direction });
  };

  // --- FILTER & SEARCH & SORT ENGINE LOOP ---
  const processedComplaints = React.useMemo(() => {
    let dataList = [...complaints];

    // 1. Role-Based Filter Layer
    if (currentUserRole !== 'Admin') {
      dataList = dataList.filter(item => 
        item.allottedEngineer.toLowerCase() === currentUserRole.toLowerCase()
      );
    }

    // 2. Real-Time Text Search Filtering Layer
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      dataList = dataList.filter(item => 
        item.customerName.toLowerCase().includes(query) ||
        item.area.toLowerCase().includes(query) ||
        item.productModel.toLowerCase().includes(query) ||
        item.problem.toLowerCase().includes(query) ||
        item.allottedEngineer.toLowerCase().includes(query)
      );
    }

    // 3. Dynamic Sort Layer
    if (sortConfig.field !== null) {
      dataList.sort((a, b) => {
        let valA = a[sortConfig.field] ? a[sortConfig.field].toString().toLowerCase() : '';
        let valB = b[sortConfig.field] ? b[sortConfig.field].toString().toLowerCase() : '';

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return dataList;
  }, [complaints, currentUserRole, searchQuery, sortConfig]);

  const getSortIcon = (fieldName) => {
    if (sortConfig.field !== fieldName) return '↕️';
    return sortConfig.direction === 'asc' ? '🔼' : '🔽';
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen font-sans relative">
      
      {/* APP OVERVIEW CONTROLS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 bg-white p-4 rounded-lg shadow-sm border border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">⚙️ Live Field Operations Center</h2>
          <p className="text-slate-500 text-xs mt-0.5">MERN Real-Time Socket Gateway Active.</p>
        </div>
        
        {/* INTERACTIVE CONTROLS CONTAINER */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          
          {/* SIMULATED LOGIN MANAGER */}
          <div className="flex items-center gap-2 bg-slate-100 border border-slate-300 rounded px-3 py-1.5">
            <span className="text-xs font-bold text-slate-600">👤 Session View:</span>
            <select 
              value={currentUserRole} 
              onChange={(e) => setCurrentUserRole(e.target.value)}
              className="bg-white text-xs font-semibold rounded p-1 border border-slate-300 focus:outline-none text-indigo-700"
            >
              <option value="Admin">System Administrator</option>
              <option value="Arun">Field Worker: Arun</option>
              <option value="Suresh">Field Worker: Suresh</option>
            </select>
          </div>

          <button 
            onClick={() => setIsFormOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded text-sm shadow transition-all"
          >
            ＋ File New Complaint
          </button>
        </div>
      </div>

      {/* SEARCH AND CONTROL TOOLBAR BAR */}
      <div className="mb-4">
        <div className="relative max-w-md shadow-sm">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400 text-sm">🔍</span>
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type to search by name, area, model or engineer..."
            className="w-full border border-slate-300 rounded-lg pl-9 pr-4 py-2 text-sm bg-white focus:outline-indigo-500 text-slate-700"
          />
        </div>
      </div>

      {/* POPUP CONTAINER MODAL BOX */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md border border-slate-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800">📝 Customer Query Form</h3>
              <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">✕</button>
            </div>
            
            <form onSubmit={handleCustomerSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase">Customer Name</label>
                <input type="text" required value={customerForm.customerName} onChange={(e) => setCustomerForm({...customerForm, customerName: e.target.value})} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-slate-500" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase">Phone Number</label>
                <input type="tel" required value={customerForm.phoneNumber} onChange={(e) => setCustomerForm({...customerForm, phoneNumber: e.target.value})} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-slate-500" placeholder="9876543210" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Area</label>
                  <input type="text" required value={customerForm.area} onChange={(e) => setCustomerForm({...customerForm, area: e.target.value})} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-slate-500" placeholder="Ambattur" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Product Type</label>
                  <input type="text" required value={customerForm.productType} onChange={(e) => setCustomerForm({...customerForm, productType: e.target.value})} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-slate-500" placeholder="AC" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase">Product Model</label>
                <input type="text" required value={customerForm.productModel} onChange={(e) => setCustomerForm({...customerForm, productModel: e.target.value})} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-slate-500" placeholder="Voltas-1.5T" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase">Problem Details</label>
                <textarea required rows="2" value={customerForm.problem} onChange={(e) => setCustomerForm({...customerForm, problem: e.target.value})} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-slate-500" placeholder="Describe issue..."></textarea>
              </div>
              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded text-sm transition-colors">Submit Query</button>
            </form>
          </div>
        </div>
      )}

      {/* MONITOR BOARD MONITOR TABLE */}
      <div className="overflow-x-auto bg-white rounded-lg shadow">
        <table className="w-full border-collapse text-left text-sm text-slate-600">
          <thead className="bg-slate-800 text-white uppercase text-xs tracking-wider select-none">
            <tr>
              <th className="p-4">Date & Time</th>
              
              {/* ACCESSIBLE INTERACTIVE FILTER BUTTONS */}
              <th className="p-2">
                <button
                  type="button"
                  onClick={() => requestSort('customerName')}
                  className="w-full text-left bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded px-3 py-2 flex items-center justify-between transition-colors text-white font-bold tracking-wider"
                >
                  <span>Customer Details</span>
                  <span className="text-sm bg-slate-900 px-1.5 py-0.5 rounded text-amber-400 font-mono">
                    {getSortIcon('customerName')}
                  </span>
                </button>
              </th>
              
              <th className="p-4">Area</th>
              <th className="p-4">Product (Model)</th>
              <th className="p-4">Problem Description</th>
              <th className="p-4">Assigned Engineer</th>
              
              <th className="p-2">
                <button
                  type="button"
                  onClick={() => requestSort('callStatus')}
                  className="w-full text-left bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded px-3 py-2 flex items-center justify-between transition-colors text-white font-bold tracking-wider"
                >
                  <span>Status</span>
                  <span className="text-sm bg-slate-900 px-1.5 py-0.5 rounded text-amber-400 font-mono">
                    {getSortIcon('callStatus')}
                  </span>
                </button>
              </th>
              
              <th className="p-4 text-center">Action Framework</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {processedComplaints.map((item) => (
              <tr key={item._id} className="hover:bg-slate-50 transition-colors">
                <td className="p-4 whitespace-nowrap">{item.date} ({item.time})</td>
                <td className="p-4">
                  <div className="font-semibold text-slate-900">{item.customerName}</div>
                  <div className="text-xs text-slate-400">{item.phoneNumber}</div>
                </td>
                <td className="p-4">{item.area}</td>
                <td className="p-4">{item.productType} <span className="text-xs text-slate-400">({item.productModel})</span></td>
                <td className="p-4 text-rose-600 font-medium max-w-xs truncate">{item.problem}</td>
                <td className={`p-4 font-bold ${item.allottedEngineer === 'Not Assigned' ? 'text-slate-400' : 'text-emerald-600'}`}>
                  {item.allottedEngineer}
                </td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded text-xs font-semibold tracking-wide
                    ${item.callStatus === 'Pending' ? 'bg-rose-100 text-rose-800' : ''}
                    ${item.callStatus === 'Assigned' ? 'bg-amber-100 text-amber-800' : ''}
                    ${item.callStatus === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : ''}
                  `}>
                    {item.callStatus}
                  </span>
                </td>
                <td className="p-4 text-center">
                  <div className="flex items-center justify-center gap-2">
                    {selectedId === item._id ? (
                      <form onSubmit={(e) => handleUpdate(e, item._id)} className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded border border-slate-200">
                        <input 
                          type="text" placeholder="e.g. Arun" value={allocation.engineer}
                          onChange={(e) => setAllocation({ ...allocation, engineer: e.target.value })}
                          className="border border-slate-300 rounded px-2 py-1 w-24 text-xs focus:outline-slate-500"
                        />
                        <select 
                          value={allocation.status} onChange={(e) => setAllocation({ ...allocation, status: e.target.value })}
                          className="border border-slate-300 rounded px-1 py-1 text-xs bg-white focus:outline-slate-500"
                        >
                          <option value="Assigned">Assigned</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                        <button type="submit" className="bg-emerald-500 text-white font-semibold px-2 py-1 rounded text-xs">Save</button>
                        <button type="button" onClick={() => setSelectedId(null)} className="bg-rose-500 text-white font-semibold px-1.5 py-1 rounded text-xs">X</button>
                      </form>
                    ) : (
                      <>
                        {/* ONLY SYSTEM ADMIN CAN REASSIGN TARGET WORKERS */}
                        {currentUserRole === 'Admin' && (
                          <button 
                            onClick={() => {
                              setSelectedId(item._id);
                              setAllocation({ engineer: item.allottedEngineer !== 'Not Assigned' ? item.allottedEngineer : '', status: item.callStatus });
                            }}
                            className="bg-sky-500 hover:bg-sky-600 text-white font-medium px-3 py-1 rounded text-xs transition-all shadow-sm"
                          >
                            Assign / Edit
                          </button>
                        )}

                        {/* WORKER RESOLUTION CONSOLE ACTION BUTTON */}
                        {item.callStatus === 'Assigned' && (
                          <button 
                            onClick={() => handleQuickResolve(item)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-3 py-1 rounded text-xs transition-all shadow-sm flex items-center gap-1"
                            title="Mark as Finished"
                          >
                            ✓ Finish
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {processedComplaints.length === 0 && (
              <tr>
                <td colSpan="8" className="text-center text-slate-400 p-12 bg-slate-50">
                  No records match your current view configuration or search values.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Dashboard;