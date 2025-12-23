import React, { useState, useEffect } from 'react';

function PptSummary() {
  const [pptText, setPptText] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState('');

  // Load uploaded files from backend
  useEffect(() => {
    loadUploadedFiles();
  }, []);

  const loadUploadedFiles = async () => {
    try {
      const response = await fetch('http://localhost:4000/api/files');
      if (response.ok) {
        const data = await response.json();
        setUploadedFiles(data.files || []);
      }
    } catch (err) {
      console.error('Error loading files:', err);
    }
  };

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    setPptText(''); // Clear manual input
    setSummary('');
    setError('');
  };

  const handleSummarize = async () => {
    if (!selectedFile && !pptText.trim()) {
      setError('Please select a file or enter content to summarize.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let summaryData;

      if (selectedFile) {
        // Use backend API for file processing
        const response = await fetch(`http://localhost:4000/api/ppt/process/${selectedFile.id}`);
        if (!response.ok) {
          throw new Error('Failed to process file');
        }
        const data = await response.json();
        summaryData = data.summary;
      } else {
        // Use manual text input with AI chat API
        const response = await fetch('http://localhost:4000/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: `Please summarize this educational content in both English and Tamil. Make it clear and concise for students: ${pptText}`,
            user: 'student'
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to generate summary');
        }

        const data = await response.json();
        summaryData = {
          title: 'Manual Content Summary',
          summary: data.reply,
          keyPoints: ['Content summarized using AI assistant']
        };
      }

      // Format the summary display
      const formattedSummary = `
📖 **${summaryData.title || 'Presentation Summary'}**

${summaryData.summary || summaryData}

${summaryData.keyPoints ? `🔑 **Key Points:**
${summaryData.keyPoints.map(point => `• ${point}`).join('\n')}` : ''}

${summaryData.topics ? `📚 **Topics Covered:**
${summaryData.topics.map(topic => `• ${topic}`).join(', ')}` : ''}
      `.trim();

      setSummary(formattedSummary);

    } catch (err) {
      console.error('Summarization error:', err);
      setError('⚠️ Error generating summary. Please check your connection and try again.');
      setSummary('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: '30px', textAlign: 'center', padding: '20px' }}>
      <h3>📚 AI-Powered PPT Summary</h3>
      <p>Get intelligent summaries of your presentations in English and Tamil</p>

      {error && (
        <div style={{
          color: 'red',
          padding: '10px',
          margin: '10px 0',
          backgroundColor: '#ffe6e6',
          borderRadius: '5px',
          border: '1px solid #ffcccc'
        }}>
          {error}
        </div>
      )}

      {/* Available Files Section */}
      <div style={{ marginBottom: '30px', textAlign: 'left', maxWidth: '700px', margin: 'auto' }}>
        <h4>📋 Available Files:</h4>
        {uploadedFiles.length === 0 ? (
          <p style={{ color: '#666', fontStyle: 'italic' }}>
            No files uploaded yet. Ask your teacher to upload PPT files first.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '10px' }}>
            {uploadedFiles.map((file) => (
              <div
                key={file.id}
                style={{
                  padding: '15px',
                  border: selectedFile?.id === file.id ? '2px solid #007bff' : '1px solid #ddd',
                  borderRadius: '8px',
                  backgroundColor: selectedFile?.id === file.id ? '#e7f3ff' : 'white',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onClick={() => handleFileSelect(file)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>📄 {file.name}</strong>
                    <br />
                    <small style={{ color: '#666' }}>
                      Size: {(file.size / 1024).toFixed(1)} KB |
                      Uploaded: {new Date(file.uploadedAt).toLocaleString()}
                    </small>
                  </div>
                  {selectedFile?.id === file.id && (
                    <div style={{ color: '#007bff', fontSize: '20px' }}>✓</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manual Input Section */}
      <div style={{ marginBottom: '20px' }}>
        <h4>Or enter content manually:</h4>
        <textarea
          rows="6"
          cols="70"
          placeholder="Paste PPT content, notes, or any educational text here for summarization..."
          value={pptText}
          onChange={(e) => {
            setPptText(e.target.value);
            setSelectedFile(null); // Clear file selection when manual input
            setError('');
          }}
          style={{
            padding: '12px',
            margin: '10px 0',
            border: '2px solid #ddd',
            borderRadius: '8px',
            fontSize: '14px',
            width: '100%',
            maxWidth: '600px',
            resize: 'vertical'
          }}
        />
      </div>

      <button
        onClick={handleSummarize}
        disabled={loading || (!selectedFile && !pptText.trim())}
        style={{
          padding: '15px 30px',
          backgroundColor: (selectedFile || pptText.trim()) && !loading ? '#28a745' : '#6c757d',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: (selectedFile || pptText.trim()) && !loading ? 'pointer' : 'not-allowed',
          fontSize: '16px',
          fontWeight: 'bold',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          transition: 'all 0.2s ease'
        }}
      >
        {loading ? '🤖 Generating Summary...' : '📝 Generate AI Summary'}
      </button>

      {/* Summary Display */}
      <div style={{
        marginTop: '30px',
        textAlign: 'left',
        maxWidth: '700px',
        margin: '30px auto',
        padding: '25px',
        border: '2px solid #e9ecef',
        borderRadius: '12px',
        backgroundColor: summary ? '#f8f9fa' : '#ffffff',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h4 style={{ marginTop: '0', color: '#333' }}>
          📄 {summary ? 'AI Generated Summary' : 'Summary will appear here'}
        </h4>
        <div style={{
          marginTop: '15px',
          lineHeight: '1.7',
          whiteSpace: 'pre-wrap',
          fontSize: '15px',
          color: '#444'
        }}>
          {summary || 'Select a file above or enter content manually, then click "Generate AI Summary" to see the intelligent summary powered by AI.'}
        </div>
      </div>

      {/* Refresh Files Button */}
      <button
        onClick={loadUploadedFiles}
        style={{
          marginTop: '10px',
          padding: '8px 16px',
          backgroundColor: '#17a2b8',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer',
          fontSize: '14px'
        }}
      >
        🔄 Refresh Files
      </button>
    </div>
  );
}

export default PptSummary;