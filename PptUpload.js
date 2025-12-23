import React, { useState } from 'react';

function PptUpload() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Check file type
      const allowedTypes = ['.ppt', '.pptx', '.pdf', '.doc', '.docx'];
      const fileExt = selectedFile.name.toLowerCase().substring(selectedFile.name.lastIndexOf('.'));

      if (!allowedTypes.includes(fileExt)) {
        setMessage('❌ Please select a valid file type: PPT, PDF, DOC, or DOCX');
        setFile(null);
        return;
      }

      // Check file size (10MB limit)
      if (selectedFile.size > 10 * 1024 * 1024) {
        setMessage('❌ File size too large. Maximum 10MB allowed.');
        setFile(null);
        return;
      }

      setFile(selectedFile);
      setMessage(`✅ File selected: ${selectedFile.name} (${(selectedFile.size / 1024 / 1024).toFixed(2)} MB)`);
      setUploadProgress(0);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage('❌ No file selected');
      return;
    }

    setUploading(true);
    setMessage('📤 Uploading file...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:4000/api/upload/ppt', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      const data = await response.json();

      setMessage(`✅ Upload successful! File: ${data.file.originalName}`);
      setFile(null);
      setUploadProgress(100);

      // Clear the file input
      const fileInput = document.querySelector('input[type="file"]');
      if (fileInput) fileInput.value = '';

    } catch (error) {
      console.error('Upload error:', error);
      setMessage(`❌ Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{
      textAlign: 'center',
      marginTop: '30px',
      padding: '30px',
      border: '2px solid #e9ecef',
      borderRadius: '12px',
      backgroundColor: '#f8f9fa',
      maxWidth: '600px',
      margin: '30px auto'
    }}>
      <h3>📤 Upload Presentation Files</h3>
      <p>Share educational materials with your students</p>

      {message && (
        <div style={{
          padding: '10px',
          margin: '15px 0',
          borderRadius: '5px',
          backgroundColor: message.includes('✅') ? '#d4edda' : message.includes('❌') ? '#f8d7da' : '#fff3cd',
          border: `1px solid ${message.includes('✅') ? '#c3e6cb' : message.includes('❌') ? '#f5c6cb' : '#ffeaa7'}`,
          color: message.includes('✅') ? '#155724' : message.includes('❌') ? '#721c24' : '#856404'
        }}>
          {message}
        </div>
      )}

      <div style={{ margin: '20px 0' }}>
        <input
          type="file"
          accept=".ppt,.pptx,.pdf,.doc,.docx"
          onChange={handleFileChange}
          disabled={uploading}
          style={{
            padding: '10px',
            border: '2px dashed #007bff',
            borderRadius: '8px',
            backgroundColor: '#ffffff',
            cursor: uploading ? 'not-allowed' : 'pointer',
            width: '100%',
            maxWidth: '400px'
          }}
        />
      </div>

      {file && (
        <div style={{
          margin: '20px 0',
          padding: '15px',
          backgroundColor: '#e7f3ff',
          borderRadius: '8px',
          border: '1px solid #b3d7ff'
        }}>
          <h4>📄 File Details:</h4>
          <p><strong>Name:</strong> {file.name}</p>
          <p><strong>Size:</strong> {(file.size / 1024 / 1024).toFixed(2)} MB</p>
          <p><strong>Type:</strong> {file.type || 'Unknown'}</p>
        </div>
      )}

      {uploading && (
        <div style={{ margin: '20px 0' }}>
          <div style={{
            width: '100%',
            height: '20px',
            backgroundColor: '#e9ecef',
            borderRadius: '10px',
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${uploadProgress}%`,
              height: '100%',
              backgroundColor: '#007bff',
              transition: 'width 0.3s ease'
            }}></div>
          </div>
          <p>Uploading... {uploadProgress}%</p>
        </div>
      )}

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        style={{
          padding: '15px 30px',
          backgroundColor: file && !uploading ? '#28a745' : '#6c757d',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: file && !uploading ? 'pointer' : 'not-allowed',
          fontSize: '16px',
          fontWeight: 'bold',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          transition: 'all 0.2s ease'
        }}
      >
        {uploading ? '📤 Uploading...' : '🚀 Upload File'}
      </button>

      <div style={{
        marginTop: '20px',
        padding: '15px',
        backgroundColor: '#e9ecef',
        borderRadius: '8px',
        fontSize: '14px'
      }}>
        <h5>📋 Supported Formats:</h5>
        <p>• PowerPoint files (.ppt, .pptx)<br />
           • PDF documents (.pdf)<br />
           • Word documents (.doc, .docx)</p>
        <p><strong>Maximum file size:</strong> 10MB</p>
      </div>
    </div>
  );
}

export default PptUpload;