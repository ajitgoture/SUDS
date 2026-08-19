import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { SocketContext } from '../../context/SocketContext';
import { AppContext } from '../../context/AppContext';
import { Plus, Droplet, Search, Filter, AlertCircle, CheckCircle, Clock } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function BloodBankPortal() {
  const { token, user } = useContext(AppContext);
  const { socket } = useContext(SocketContext);
  
  const [inventory, setInventory] = useState([]);
  const [requests, setRequests] = useState([]);
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUnit, setNewUnit] = useState({ bloodGroup: 'A+', unitId: '', collectionDate: '', expiryDate: '' });
  
  const [filterGroup, setFilterGroup] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const fetchInventory = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/blood-bank/inventory`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) setInventory(data.inventory);
    } catch (err) {
      console.error('Error fetching inventory:', err);
      addAlert('Failed to fetch inventory', 'error');
    }
  };

  const fetchRequests = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/blood/requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) setRequests(data.requests);
    } catch (err) {
      console.error('Error fetching requests:', err);
      addAlert('Failed to fetch requests', 'error');
    }
  };

  useEffect(() => {
    if (token) {
      fetchInventory();
      fetchRequests();
    }
    
    if (socket) {
      socket.on('blood_inventory_updated', fetchInventory);
      socket.on('blood_unit_issued', fetchInventory);
      socket.on('blood_unit_used', fetchInventory);
      socket.on('blood_request_updated', fetchRequests);
      
      return () => {
        socket.off('blood_inventory_updated');
        socket.off('blood_unit_issued');
        socket.off('blood_unit_used');
        socket.off('blood_request_updated');
      };
    }
  }, [token, socket]);

  const handleAddUnit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/blood-bank/inventory`, newUnit, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowAddModal(false);
      setNewUnit({ bloodGroup: 'A+', unitId: '', collectionDate: '', expiryDate: '' });
      fetchInventory();
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding unit');
    }
  };

  const handleIssue = async (id) => {
    if(!window.confirm('Are you sure you want to issue this reserved unit?')) return;
    try {
      await axios.patch(`${API_URL}/blood-bank/inventory/${id}/issue`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchInventory();
    } catch (err) {
      alert(err.response?.data?.message || 'Error issuing unit');
    }
  };

  const handleUse = async (id) => {
    if(!window.confirm('Are you sure you want to mark this unit as used/consumed?')) return;
    try {
      await axios.patch(`${API_URL}/blood-bank/inventory/${id}/use`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchInventory();
    } catch (err) {
      alert(err.response?.data?.message || 'Error marking unit as used');
    }
  };

  const isExpired = (date) => new Date(date) < new Date();

  // Stats
  const availableCount = inventory.filter(i => i.status === 'AVAILABLE' && !isExpired(i.expiryDate)).length;
  const reservedCount = inventory.filter(i => i.status === 'RESERVED').length;
  const issuedCount = inventory.filter(i => i.status === 'ISSUED').length;
  const expiredCount = inventory.filter(i => isExpired(i.expiryDate) && i.status === 'AVAILABLE').length;

  const groupedInventory = BLOOD_GROUPS.reduce((acc, bg) => {
    acc[bg] = inventory.filter(i => i.bloodGroup === bg && i.status === 'AVAILABLE' && !isExpired(i.expiryDate)).length;
    return acc;
  }, {});

  const filteredInventory = inventory.filter(i => {
    if (filterGroup && i.bloodGroup !== filterGroup) return false;
    if (filterStatus && i.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <Droplet className="text-red-500 w-8 h-8" />
          Blood Bank Portal
        </h1>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition"
        >
          <Plus className="w-5 h-5" /> Add Unit
        </button>
      </div>

      {/* DASHBOARD CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-green-500">
          <p className="text-sm text-gray-500 font-medium">Available Units</p>
          <p className="text-3xl font-bold text-gray-800">{availableCount}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-yellow-500">
          <p className="text-sm text-gray-500 font-medium">Reserved</p>
          <p className="text-3xl font-bold text-gray-800">{reservedCount}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-blue-500">
          <p className="text-sm text-gray-500 font-medium">Issued</p>
          <p className="text-3xl font-bold text-gray-800">{issuedCount}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 border-l-4 border-gray-500">
          <p className="text-sm text-gray-500 font-medium">Expired</p>
          <p className="text-3xl font-bold text-gray-800">{expiredCount}</p>
        </div>
      </div>

      {/* BLOOD GROUP DISTRIBUTION */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">Available Inventory by Group</h2>
        <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
          {BLOOD_GROUPS.map(bg => (
            <div key={bg} className="flex flex-col items-center justify-center p-4 bg-red-50 rounded-lg border border-red-100">
              <span className="text-xl font-bold text-red-600">{bg}</span>
              <span className="text-2xl font-black text-gray-800 mt-1">{groupedInventory[bg]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* INVENTORY TABLE */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="p-4 border-b flex flex-col md:flex-row gap-4 items-center justify-between bg-gray-50">
          <h2 className="text-lg font-bold text-gray-800">Inventory Registry</h2>
          <div className="flex gap-2 w-full md:w-auto">
            <select 
              value={filterGroup} 
              onChange={e => setFilterGroup(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:ring-red-500 focus:border-red-500"
            >
              <option value="">All Groups</option>
              {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
            </select>
            <select 
              value={filterStatus} 
              onChange={e => setFilterStatus(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:ring-red-500 focus:border-red-500"
            >
              <option value="">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="ISSUED">Issued</option>
              <option value="USED">Used</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-100 text-gray-600 uppercase">
              <tr>
                <th className="px-6 py-3">Unit ID</th>
                <th className="px-6 py-3">Group</th>
                <th className="px-6 py-3">Expiry Date</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredInventory.map(unit => {
                const expired = isExpired(unit.expiryDate);
                const showStatus = expired && unit.status === 'AVAILABLE' ? 'EXPIRED' : unit.status;
                
                return (
                  <tr key={unit._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{unit.unitId}</td>
                    <td className="px-6 py-4">
                      <span className="bg-red-100 text-red-800 px-2 py-1 rounded font-bold">{unit.bloodGroup}</span>
                    </td>
                    <td className="px-6 py-4">
                      {new Date(unit.expiryDate).toLocaleDateString()}
                      {expired && unit.status === 'AVAILABLE' && <AlertCircle className="w-4 h-4 text-red-500 inline ml-2" />}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold
                        ${showStatus === 'AVAILABLE' ? 'bg-green-100 text-green-800' : ''}
                        ${showStatus === 'RESERVED' ? 'bg-yellow-100 text-yellow-800' : ''}
                        ${showStatus === 'ISSUED' ? 'bg-blue-100 text-blue-800' : ''}
                        ${showStatus === 'USED' ? 'bg-gray-200 text-gray-800' : ''}
                        ${showStatus === 'EXPIRED' ? 'bg-red-100 text-red-800' : ''}
                      `}>
                        {showStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {unit.status === 'RESERVED' && (
                        <button onClick={() => handleIssue(unit._id)} className="text-blue-600 hover:underline mr-3 font-medium">Issue Unit</button>
                      )}
                      {unit.status === 'ISSUED' && (
                        <button onClick={() => handleUse(unit._id)} className="text-gray-600 hover:underline font-medium">Mark Used</button>
                      )}
                    </td>
                  </tr>
                )
              })}
              {filteredInventory.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-gray-500">No inventory found matching criteria.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* BLOOD REQUESTS */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
          <h2 className="text-lg font-bold text-gray-800">Active Hospital Requests</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-100 text-gray-600 uppercase">
              <tr>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">Hospital</th>
                <th className="px-6 py-3">Group</th>
                <th className="px-6 py-3">Required</th>
                <th className="px-6 py-3">Reserved</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {requests.map(req => (
                <tr key={req._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-xs font-mono">{req._id.substring(18)}</td>
                  <td className="px-6 py-4 font-medium">{req.hospitalName}</td>
                  <td className="px-6 py-4 font-bold text-red-600">{req.bloodGroup}</td>
                  <td className="px-6 py-4">{req.unitsRequired}</td>
                  <td className="px-6 py-4 font-medium text-yellow-600">{req.reservedUnits}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-gray-100 rounded text-xs font-medium">
                      {req.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500">No active blood requests.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD UNIT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Add Blood Unit</h2>
            <form onSubmit={handleAddUnit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Group</label>
                <select 
                  className="w-full border rounded-lg px-3 py-2"
                  value={newUnit.bloodGroup}
                  onChange={e => setNewUnit({...newUnit, bloodGroup: e.target.value})}
                  required
                >
                  {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Unit ID (Barcode/Serial)</label>
                <input 
                  type="text" 
                  className="w-full border rounded-lg px-3 py-2"
                  value={newUnit.unitId}
                  onChange={e => setNewUnit({...newUnit, unitId: e.target.value})}
                  required 
                  placeholder="e.g. U-12345"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Collection Date</label>
                <input 
                  type="date" 
                  className="w-full border rounded-lg px-3 py-2"
                  value={newUnit.collectionDate}
                  onChange={e => setNewUnit({...newUnit, collectionDate: e.target.value})}
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                <input 
                  type="date" 
                  className="w-full border rounded-lg px-3 py-2"
                  value={newUnit.expiryDate}
                  onChange={e => setNewUnit({...newUnit, expiryDate: e.target.value})}
                  required 
                />
              </div>
              <div className="flex gap-3 justify-end mt-6">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium">Save Unit</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
