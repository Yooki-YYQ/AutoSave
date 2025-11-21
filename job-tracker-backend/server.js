// Backend API Server
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Client } = require('@notionhq/client');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Initialize clients
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const notion = new Client({
  auth: process.env.NOTION_API_KEY
});

const NOTION_DATABASE_ID = process.env.NOTION_DATABASE_ID;

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Job Tracker API is running',
    timestamp: new Date().toISOString()
  });
});

// Extract job information using OpenAI
app.post('/api/extract-job', async (req, res) => {
  try {
    const { content } = req.body;  // 只接收 content
    
    if (!content) {
      return res.status(400).json({ error: '缺少页面内容' });
    }
    
    console.log('Extracting job info from content length:', content.length);
    
    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `# Role and Objective
Extract structured job information from web page content.

# Instructions
Parse the content and extract ONLY these 5 fields:
1. position - exact job title
2. company - exact company name
3. companyDescription - copy company introduction EXACTLY from original text
4. jobDescription - copy job description/responsibilities EXACTLY from original text (e.g., "What you will be doing")
5. jobRequirements - copy job requirements/qualifications EXACTLY from original text

## Output Format
Return ONLY a valid JSON object:
{
  "position": "exact position title or null",
  "company": "exact company name or null",
  "companyDescription": "verbatim company description or null",
  "jobDescription": "verbatim job description or null",
  "jobRequirements": "verbatim job requirements or null"
}

## Critical Rules
- Copy text VERBATIM from source - do NOT summarize or rewrite
- If field cannot be found, use null
- Do NOT include any text outside the JSON
- Do NOT use markdown code blocks
- Do NOT extract or include URL

# Stop Conditions
Return valid JSON with 5 fields only.`
        },
        {
          role: "user",
          content: `Extract job information from this content:\n\n${content}`
        }
      ],
      temperature: 0.3,
      max_tokens: 2000
    });
    
    const responseText = completion.choices[0].message.content.trim();
    console.log('OpenAI response:', responseText);
    
    // Parse JSON response
    let jobInfo;
    try {
      const jsonText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      jobInfo = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      console.error('Response text:', responseText);
      return res.status(500).json({ 
        error: 'AI 返回的格式不正确',
        details: responseText 
      });
    }
    
    // 只返回 4 个字段，不包含 URL 和 status
    res.json({ jobInfo });
    
  } catch (error) {
    console.error('Extract job error:', error);
    res.status(500).json({ 
      error: '提取失败: ' + error.message 
    });
  }
});

// Add job to Notion
app.post('/api/add-to-notion', async (req, res) => {
  try {
    const jobInfo = req.body;
    
    console.log('Adding to Notion:', jobInfo);
    
    // 查询现有行数
    const queryResponse = await notion.databases.query({
      database_id: NOTION_DATABASE_ID
    });
    const currentRowCount = queryResponse.results.length;
    const newID = currentRowCount + 1;
    
    console.log(`Current rows: ${currentRowCount}, New ID: ${newID}`);
    
    // Prepare Notion properties - 匹配你的Notion数据库字段
    const properties = {
      'ID': {
        title: [{
          text: { content: String(newID) }
        }]
      },
      'Position': {
        rich_text: [{
          text: { content: jobInfo.position || '' }
        }]
      },
      'Company': {
        rich_text: [{
          text: { content: jobInfo.company || '' }
        }]
      },
      'Date': {
        date: {
          start: new Date().toISOString().split('T')[0]  // 自动填入今天日期
        }
      },
      'Status': {
        status: {
          name: jobInfo.status || 'Not started'
        }
      },
      'URL': {
        url: jobInfo.url || null
      },
      'Company Description': {
        rich_text: [{
          text: { content: (jobInfo.companyDescription || '').substring(0, 2000) }
        }]
      },
      'Job Description': {
        rich_text: [{
          text: { content: (jobInfo.jobDescription || '').substring(0, 2000) }
        }]
      },
      'Job Requirements': {
        rich_text: [{
          text: { content: (jobInfo.jobRequirements || '').substring(0, 2000) }
        }]
      },
      'Notes': {
        rich_text: [{
          text: { content: jobInfo.notes || '' }
        }]
      }
    };
    
    // Create page in Notion database
    const response = await notion.pages.create({
      parent: {
        database_id: NOTION_DATABASE_ID
      },
      properties: properties
    });
    
    console.log('Successfully added to Notion:', response.id);
    
    res.json({ 
      success: true,
      notionPageId: response.id,
      message: '成功添加到 Notion'
    });
    
  } catch (error) {
    console.error('Add to Notion error:', error);
    res.status(500).json({ 
      error: '添加到 Notion 失败: ' + error.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📋 API endpoint: http://localhost:${PORT}/api`);
  console.log(`🔑 OpenAI Key: ${process.env.OPENAI_API_KEY ? 'Configured' : 'Missing'}`);
  console.log(`📝 Notion Key: ${process.env.NOTION_API_KEY ? 'Configured' : 'Missing'}`);
  console.log(`🗄️  Database ID: ${process.env.NOTION_DATABASE_ID ? 'Configured' : 'Missing'}`);
});
