import React, { useState, useEffect, useRef } from 'react';

// 解决输入框焦点丢失问题的稳定Input组件
const StableInput = ({ value, onChange, type = "number", ...props }) => {
    const [localValue, setLocalValue] = useState(value);
    const inputRef = useRef(null);
    
    useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleChange = (e) => {
        const newValue = e.target.value;
        setLocalValue(newValue);
        onChange(newValue);
    };

    return (
        <div className="mb-2">
            {props.label && <label className="block text-sm font-medium text-gray-700 mb-1">{props.label}</label>}
            <input
                ref={inputRef}
                type={type}
                value={localValue}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                {...props}
            />
        </div>
    );
};

export default StableInput;
