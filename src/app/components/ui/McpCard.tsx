"use client";

import React, { useState } from "react";
import Editor from "@monaco-editor/react";
import { Code2, FileText, Type, Save, X, Loader2 } from "lucide-react";
import axios from 'axios';


const initialPayload = {
    tool_name: "calculator_divide",
    description: "Divide two numbers",
    code: `def execute(input_data):
    a = input_data.get("a", 0)
    b = input_data.get("b", 1)

    if b == 0:
        return {
            "error": "Division by zero is not allowed"
        }

    return {
        "result": a / b
    }`
    // tool_name: "",
    // description: "",
    // code: ``
};


export default function McpCard({ onClose }: { onClose: () => void }) {
    const [formData, setFormData] = useState(initialPayload);
    const [isSaving, setIsSaving] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        // setFormData((prev) => ({ ...prev, [name]: value }));
        const key = name === "name" ? "tool_name" : name;
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            // Your backend expects: { tool_name, description, code }
            const response = await axios.post("http://127.0.0.1:8001/add-tool", formData);

            if (response.status === 200 || response.status === 201) {
                console.log("Success:", response.data);
                alert("Tool configuration saved successfully!");
                onClose(); // Close the card on success
            }
        } catch (error: any) {
            console.error("Save failed:", error.response?.data || error.message);
            alert(`Error: ${error.response?.data?.detail || "Could not save tool configuration."}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="flex flex-col max-h-[80vh] scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            <div className="flex items-center justify-between w-full p-4 bg-white border-b border-gray-300">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <Code2 className="text-[#722477]" />
                    Edit Tool Configuration
                </h2>
                <button
                    onClick={onClose}
                    className="p-1 hover:bg-gray-100 rounded transition-colors"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-4">
                {/* Name Input */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-gray-600 flex items-center gap-1.5">
                        <Type size={14} /> Tool Name
                    </label>
                    <input
                        name="name"
                        value={formData.tool_name}
                        onChange={handleChange}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#722477] outline-none transition-all"
                        placeholder="Enter tool name..."
                    />
                </div>

                {/* Description Input */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-gray-600 flex items-center gap-1.5">
                        <FileText size={14} /> Description
                    </label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        className="w-full h-40 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#722477] outline-none transition-all"
                        placeholder="What does this tool do?"
                    />
                </div>

                {/* Code Editor Input */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-gray-600 flex items-center gap-1.5">
                        <Code2 size={14} /> Python Code
                    </label>

                    <div className="rounded-lg border border-gray-700 overflow-hidden focus-within:ring-2 focus-within:ring-[#722477] transition-all">
                        <Editor
                            height="320px" // Same as your h-80 (80 * 4px)
                            defaultLanguage="python"
                            theme="vs-dark"
                            value={formData.code}
                            onChange={(value) => {
                                // Monaco returns the string directly, not an event object
                                setFormData((prev) => ({ ...prev, code: value || "" }));
                            }}
                            options={{
                                minimap: { enabled: false },
                                fontSize: 14,
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                padding: { top: 12, bottom: 12 },
                                scrollbar: {
                                    vertical: 'hidden',        // Hide the internal scrollbar
                                    handleMouseWheel: false,   // DON'T capture the wheel
                                    alwaysConsumeMouseWheel: false, // Let the scroll "bubble up" to the card
                                },
                                fixedOverflowWidgets: true,
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 mt-2 p-2">
                <button
                    onClick={onClose}
                    disabled={isSaving}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                    Cancel
                </button>
                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-6 py-2 bg-[#722477] text-white rounded-lg hover:bg-[#5a1c5e] transition-all shadow-md active:scale-95"
                >
                    {isSaving ? (
                        <Loader2 size={18} className="animate-spin" />
                    ) : (
                        <Save size={18} />
                    )}
                    {isSaving ? "Saving..." : "Save Changes"}
                </button>
            </div>
        </div>
    );
}