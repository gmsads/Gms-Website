import React, { useState, useEffect } from 'react';
import axios from 'axios';

const DEFAULT_UPI_NUMBERS = [
  '9985330008@Chary',
  '9985330004@Swathi',
  'globalmarketingsolutions@idbi',
  '9985403636@Vinay',
];

const LOCAL_STORAGE_KEY = 'customUpiNumbers';
const ADD_CUSTOM_VALUE = '__ADD_CUSTOM__';

const getLocalCustomUpis = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
};

const saveLocalCustomUpi = (upi) => {
  try {
    const existing = getLocalCustomUpis();
    const updated = Array.from(new Set([...existing, upi]));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
};

const mergeUpiLists = (...lists) => {
  const combined = lists.flat().map((v) => String(v || '').trim()).filter(Boolean);
  return Array.from(new Set(combined));
};

function UpiSelector({
  value = '',
  onChange,
  required = false,
  placeholder = '-- Select UPI ID --',
  selectStyle = {},
  name = 'upiNumber',
  compact = false,
}) {
  const [options, setOptions] = useState(() =>
    mergeUpiLists(DEFAULT_UPI_NUMBERS, getLocalCustomUpis())
  );
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadUpiNumbers = async () => {
    try {
      const res = await axios.get('/api/upi-numbers');
      const serverList = Array.isArray(res.data) ? res.data : [];
      setOptions(mergeUpiLists(DEFAULT_UPI_NUMBERS, serverList, getLocalCustomUpis()));
    } catch (err) {
      console.error('Error fetching UPI numbers:', err);
      setOptions(mergeUpiLists(DEFAULT_UPI_NUMBERS, getLocalCustomUpis()));
    }
  };

  useEffect(() => {
    loadUpiNumbers();
    const handleSync = () => {
      setOptions((prev) => mergeUpiLists(prev, getLocalCustomUpis()));
    };
    window.addEventListener('upi-numbers-updated', handleSync);
    return () => window.removeEventListener('upi-numbers-updated', handleSync);
  }, []);

  // Ensure externally set value is always present in dropdown options
  const displayOptions = value && !options.includes(value)
    ? [...options, value]
    : options;

  const handleSelectChange = (e) => {
    const selected = e.target.value;
    if (selected === ADD_CUSTOM_VALUE) {
      setShowCustomInput(true);
      setCustomValue('');
      setErrorMsg('');
      return;
    }
    setShowCustomInput(false);
    setErrorMsg('');
    if (onChange) onChange(selected);
  };

  const handleSaveCustom = async () => {
    const trimmed = customValue.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a mobile number or UPI ID');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const res = await axios.post('/api/upi-numbers', { upiNumber: trimmed });
      const serverList = Array.isArray(res.data?.upiNumbers) ? res.data.upiNumbers : [];
      saveLocalCustomUpi(trimmed);
      setOptions(mergeUpiLists(DEFAULT_UPI_NUMBERS, serverList, getLocalCustomUpis(), [trimmed]));
    } catch (err) {
      console.error('Error saving custom UPI to database:', err);
      // Still persist locally and allow immediate selection if backend is temporarily unreachable
      saveLocalCustomUpi(trimmed);
      setOptions((prev) => mergeUpiLists(prev, [trimmed]));
    } finally {
      window.dispatchEvent(new Event('upi-numbers-updated'));
      if (onChange) onChange(trimmed);
      setShowCustomInput(false);
      setCustomValue('');
      setSaving(false);
    }
  };

  return (
    <div style={{ display: compact ? 'inline-flex' : 'block', flexDirection: 'column', gap: '6px' }}>
      <select
        name={name}
        value={showCustomInput ? ADD_CUSTOM_VALUE : value}
        onChange={handleSelectChange}
        style={selectStyle}
        required={required && !showCustomInput}
      >
        <option value="">{placeholder}</option>
        {displayOptions.map((upi) => (
          <option key={upi} value={upi}>
            {upi}
          </option>
        ))}
        <option value={ADD_CUSTOM_VALUE}>+ Add Custom UPI / Mobile Number</option>
      </select>

      {showCustomInput && (
        <div
          style={{
            display: 'flex',
            gap: '6px',
            alignItems: 'center',
            marginTop: compact ? '4px' : '6px',
            flexWrap: 'wrap',
          }}
        >
          <input
            type="text"
            value={customValue}
            onChange={(e) => {
              setCustomValue(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveCustom();
              }
            }}
            placeholder="Enter mobile number or UPI ID"
            style={{
              flex: 1,
              minWidth: '170px',
              padding: '6px 8px',
              border: '1px solid #003366',
              borderRadius: '4px',
              fontSize: '13px',
            }}
            autoFocus
          />
          <button
            type="button"
            onClick={handleSaveCustom}
            disabled={saving}
            style={{
              padding: '6px 12px',
              backgroundColor: '#28a745',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: saving ? 'not-allowed' : 'pointer',
              fontSize: '13px',
              fontWeight: '500',
            }}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCustomInput(false);
              setCustomValue('');
              setErrorMsg('');
            }}
            style={{
              padding: '6px 10px',
              backgroundColor: '#6c757d',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            Cancel
          </button>
          {errorMsg && (
            <div style={{ width: '100%', color: '#d32f2f', fontSize: '12px' }}>
              {errorMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default UpiSelector;
