import React from "react";
import "./styles.css";

const GenericButton = ({ label, onClick, disabled }) => {
  return (
    <button className="btn btn-primary" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
};

export default GenericButton;
