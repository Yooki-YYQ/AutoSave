// Global state
let extractedData = null;

// DOM elements
const analyzeBtn = document.getElementById('analyzeBtn');
const contentInput = document.getElementById('contentInput');
const confirmBtn = document.getElementById('confirmBtn');
const cancelBtn = document.getElementById('cancelBtn');
const saveSettingsBtn = document.getElementById('saveSettings');
const testConnectionBtn = document.getElementById('testConnection');
const apiEndpointInput = document.getElementById('apiEndpoint');
const statusMessage = document.getElementById('statusMessage');
const mainView = document.getElementById('mainView');
const previewView = document.getElementById('previewView');
const previewBox = document.getElementById('preview');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadSavedData(); // 恢复之前保存的数据
  setupEventListeners();
});

// Load saved data from storage
async function loadSavedData() {
  const result = await chrome.storage.local.get(['extractedData', 'pastedContent']);
  
  if (result.extractedData) {
    extractedData = result.extractedData;
    showPreview(extractedData);
    showStatus('Restored previous data', 'info');
  }
  
  if (result.pastedContent) {
    contentInput.value = result.pastedContent;
  }
}

// Load saved settings
async function loadSettings() {
  const result = await chrome.storage.sync.get(['apiEndpoint']);
  if (result.apiEndpoint) {
    apiEndpointInput.value = result.apiEndpoint;
  } else {
    apiEndpointInput.value = 'http://localhost:3000/api';
  }
}

// Setup event listeners
function setupEventListeners() {
  analyzeBtn.addEventListener('click', analyzeContent);
  confirmBtn.addEventListener('click', confirmAndAddToNotion);
  cancelBtn.addEventListener('click', cancelPreview);
  saveSettingsBtn.addEventListener('click', saveSettings);
  testConnectionBtn.addEventListener('click', testConnection);
  
  // 实时保存文本框内容
  contentInput.addEventListener('input', async () => {
    const content = contentInput.value;
    await chrome.storage.local.set({ pastedContent: content });
  });
}

// Save settings
async function saveSettings() {
  const apiEndpoint = apiEndpointInput.value.trim();
  
  if (!apiEndpoint) {
    showStatus('Please enter API URL', 'error');
    return;
  }
  
  await chrome.storage.sync.set({ apiEndpoint });
  showStatus('Settings saved ✓', 'success');
}

// Test API connection
async function testConnection() {
  const apiEndpoint = apiEndpointInput.value.trim();
  
  if (!apiEndpoint) {
    showStatus('Please enter API URL first', 'error');
    return;
  }
  
  showStatus('测试连接中...', 'info');
  testConnectionBtn.disabled = true;
  
  try {
    const response = await fetch(`${apiEndpoint}/health`);
    
    if (response.ok) {
      const data = await response.json();
      showStatus(`Connection successful ✓ (${data.message})`, 'success');
    } else {
      showStatus('Connection failed, check API URL', 'error');
    }
  } catch (error) {
    showStatus(`Connection failed: ${error.message}`, 'error');
  } finally {
    testConnectionBtn.disabled = false;
  }
}

// Analyze pasted content
async function analyzeContent() {
  try {
    const content = contentInput.value.trim();
    
    if (!content || content.length < 50) {
      showStatus('Please paste job content! Content too short.', 'warning');
      return;
    }
    
    showStatus('Analyzing content with AI...', 'info');
    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = '<span class="loading"></span> 分析中...';
    
    // Get API endpoint
    const { apiEndpoint } = await chrome.storage.sync.get(['apiEndpoint']);
    
    if (!apiEndpoint) {
      showStatus('Please configure API URL first', 'error');
      return;
    }
    
    // Get current tab URL
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Send to backend for AI processing
    const response = await fetch(`${apiEndpoint}/extract-job`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: content  // 只发送内容，不发送 URL
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Request failed');
    }
    
    const data = await response.json();
    extractedData = data.jobInfo;
    
    // 保存到 chrome.storage
    await chrome.storage.local.set({ 
      extractedData: extractedData,
      pastedContent: content 
    });
    
    // Show preview
    showPreview(extractedData);
    showStatus('Analysis successful! Please verify the information', 'success');
    
  } catch (error) {
    console.error('Analyze error:', error);
    showStatus(`Analysis failed: ${error.message}`, 'error');
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.innerHTML = '🤖 Analyze Content';
  }
}

// Show preview of extracted data
function showPreview(data) {
  mainView.classList.add('hidden');
  previewView.classList.remove('hidden');
  
  // Format preview with editable fields
  let html = '<h3 style="margin-top: 0;">AI Extracted Information (Editable):</h3>';
  
  const inputStyle = `
    width: 100%;
    padding: 8px;
    border: 1px solid #ddd;
    border-radius: 4px;
    box-sizing: border-box;
    font-size: 13px;
  `;
  
  const textareaStyle = `
    width: 100%;
    padding: 8px;
    border: 1px solid #ddd;
    border-radius: 4px;
    box-sizing: border-box;
    font-size: 13px;
    resize: vertical;
  `;
  
  // Editable AI extracted fields
  html += `
    <div class="field" style="margin-bottom: 10px;">
      <label style="font-weight: 600; display: block; margin-bottom: 5px;">Position:</label>
      <input type="text" id="editPosition" value="${escapeHtml(data.position || '')}" 
        placeholder="Job Title" style="${inputStyle}">
    </div>
    
    <div class="field" style="margin-bottom: 10px;">
      <label style="font-weight: 600; display: block; margin-bottom: 5px;">Company:</label>
      <input type="text" id="editCompany" value="${escapeHtml(data.company || '')}" 
        placeholder="Company Name" style="${inputStyle}">
    </div>
    
    <div class="field" style="margin-bottom: 10px;">
      <label style="font-weight: 600; display: block; margin-bottom: 5px;">Company Description:</label>
      <textarea id="editCompanyDescription" placeholder="Company Description" 
        style="${textareaStyle} height: 80px;">${escapeHtml(data.companyDescription || '')}</textarea>
    </div>
    
    <div class="field" style="margin-bottom: 10px;">
      <label style="font-weight: 600; display: block; margin-bottom: 5px;">Job Description:</label>
      <textarea id="editJobDescription" placeholder="Job Description/Responsibilities" 
        style="${textareaStyle} height: 100px;">${escapeHtml(data.jobDescription || '')}</textarea>
    </div>
    
    <div class="field" style="margin-bottom: 10px;">
      <label style="font-weight: 600; display: block; margin-bottom: 5px;">Job Requirements:</label>
      <textarea id="editJobRequirements" placeholder="Job Requirements" 
        style="${textareaStyle} height: 100px;">${escapeHtml(data.jobRequirements || '')}</textarea>
    </div>
  `;
  
  // Manual input fields
  html += `
    <h3 style="margin-top: 20px;">Manual Input:</h3>
    <div class="field" style="margin-bottom: 10px;">
      <label style="font-weight: 600; display: block; margin-bottom: 5px;">URL:</label>
      <input type="text" id="manualUrl" value="${escapeHtml(data.url || '')}" 
        placeholder="Job URL" style="${inputStyle}">
    </div>
    
    <div class="field" style="margin-bottom: 10px;">
      <label style="font-weight: 600; display: block; margin-bottom: 5px;">Notes (可选):</label>
      <textarea id="manualNotes" placeholder="Notes" 
        style="${textareaStyle} height: 60px;">${escapeHtml(data.notes || '')}</textarea>
    </div>
    
    <p style="font-size: 12px; color: #666; margin-top: 10px;">
      Note: CL and CV files need to be uploaded manually in Notion
    </p>
  `;
  
  previewBox.innerHTML = html;
  
  // Add event listeners for auto-save
  setupAutoSave();
}

// Confirm and add to Notion
async function confirmAndAddToNotion() {
  try {
    showStatus('Adding to Notion...', 'info');
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<span class="loading"></span> Adding...';
    
    // Get all values from input fields (including edited AI data)
    const finalData = {
      position: document.getElementById('editPosition')?.value.trim() || '',
      company: document.getElementById('editCompany')?.value.trim() || '',
      companyDescription: document.getElementById('editCompanyDescription')?.value.trim() || '',
      jobDescription: document.getElementById('editJobDescription')?.value.trim() || '',
      jobRequirements: document.getElementById('editJobRequirements')?.value.trim() || '',
      url: document.getElementById('manualUrl')?.value.trim() || '',
      notes: document.getElementById('manualNotes')?.value.trim() || '',
      status: 'Not started'
    };
    
    const { apiEndpoint } = await chrome.storage.sync.get(['apiEndpoint']);
    
    const response = await fetch(`${apiEndpoint}/add-to-notion`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(finalData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Add failed');
    }
    
    showStatus('Successfully added to Notion! ✓', 'success');
    
    // 清除保存的数据
    await chrome.storage.local.remove(['extractedData', 'pastedContent']);
    
    // Reset after 2 seconds
    setTimeout(() => {
      cancelPreview();
      contentInput.value = ''; // 清空文本框
    }, 2000);
    
  } catch (error) {
    console.error('Add to Notion error:', error);
    showStatus(`Add failed: ${error.message}`, 'error');
  } finally {
    confirmBtn.disabled = false;
    confirmBtn.innerHTML = '✅ Confirm & Add to Notion';
  }
}

// Cancel preview
async function cancelPreview() {
  // 清除保存的数据
  await chrome.storage.local.remove(['extractedData', 'pastedContent']);
  
  previewView.classList.add('hidden');
  mainView.classList.remove('hidden');
  extractedData = null;
  contentInput.value = '';
  statusMessage.classList.add('hidden');
}

// Show status message
function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = `status ${type}`;
  statusMessage.classList.remove('hidden');
}

// Utility function to truncate text
function truncate(text, maxLength) {
  if (!text) return '未提取到';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Setup auto-save for all input fields
function setupAutoSave() {
  const fields = [
    'editPosition',
    'editCompany',
    'editCompanyDescription',
    'editJobDescription',
    'editJobRequirements',
    'manualUrl',
    'manualNotes'
  ];
  
  fields.forEach(fieldId => {
    const element = document.getElementById(fieldId);
    if (element) {
      element.addEventListener('input', async () => {
        // Get all current values
        const currentData = {
          position: document.getElementById('editPosition')?.value || '',
          company: document.getElementById('editCompany')?.value || '',
          companyDescription: document.getElementById('editCompanyDescription')?.value || '',
          jobDescription: document.getElementById('editJobDescription')?.value || '',
          jobRequirements: document.getElementById('editJobRequirements')?.value || '',
          url: document.getElementById('manualUrl')?.value || '',
          notes: document.getElementById('manualNotes')?.value || ''
        };
        
        // Save to storage
        await chrome.storage.local.set({ extractedData: currentData });
      });
    }
  });
}
