import React from 'react'
import './styles.css'

const GenericTextInput = ({ label, value, onChange, type, placeholder, disabled }) => {
  return (
    <div className="form-group">
      <label htmlFor={label}>{label}</label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled} />
    </div>
  );
};

export default GenericTextInput;