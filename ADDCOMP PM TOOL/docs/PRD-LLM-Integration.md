# Product Requirements Document: LLM Integration for NOVE Platform

**Document Version:** 1.0  
**Date:** October 23, 2025  
**Status:** Future Implementation  
**Priority:** Phase 2 (Post-MVP)  
**Author:** Product Team

---

## Executive Summary

This PRD outlines the integration of Large Language Model (LLM) capabilities into the NOVE Platform, enabling users to interact with the system using natural language commands instead of traditional UI interactions. This feature aligns with NOVE's mobile-first philosophy by providing a chat/voice-style interface for task management.

---

## Background & Context

### Current State
- NOVE Platform uses traditional UI-based interactions (buttons, forms, drag-and-drop)
- Users must navigate through multiple screens to perform operations
- Mobile users face complexity in UI navigation
- All operations require manual clicking/tapping

### Opportunity
Based on industry research (reference: Tisha Singh's implementation at SalesLink), LLM integration allows users to:
- Execute commands via natural language: "Show my tasks for today"
- Perform CRUD operations conversationally: "Move task X to completed"
- Generate reports on-demand: "Show project progress for active projects"
- Interact via chat/voice interface on mobile devices

### Strategic Alignment
- **Mobile-First Goal**: Chat interface is more natural on mobile than complex UI
- **Simplicity Principle**: Aligns with "1-3 daily tasks" philosophy
- **Human Resource Optimization**: Faster task updates = more productive employees
- **Competitive Advantage**: Most PM tools lack conversational interfaces

---

## Problem Statement

**For Employees:**
- Navigating complex PM tools on mobile is time-consuming
- Updating task status requires multiple clicks/taps
- Finding specific information requires knowing where to look in the UI

**For Managers:**
- Generating ad-hoc reports requires manual filtering and navigation
- Quick status checks involve opening multiple screens
- Mobile project management is cumbersome

**Business Impact:**
- Reduced productivity due to UI complexity
- Lower mobile adoption rates
- Increased time-to-complete simple operations

---

## Solution Overview

### Core Concept: Dual Client Architecture

NOVE Platform will support two client interaction modes:

1. **Traditional UI Client** (Existing)
   - React-based web/mobile interface
   - Button/form-based interactions
   - Visual dashboards and kanban boards

2. **LLM Client** (New)
   - Natural language command interface
   - Chat-style interaction
   - Voice command support (future)
   - Same backend APIs, different input method

### How It Works

```
User → "Show my tasks for today"
  ↓
LLM Service (interprets intent)
  ↓
Calls: GET /api/v1/task/get-task?assigned_to_uuid=USER_ID&date=TODAY
  ↓
Returns formatted response
  ↓
User sees: "You have 3 tasks: 1) Design mockups (TODO), 2) Review PR (PROGRESS), 3) Update docs (TODO)"
```

---

## Functional Requirements

### 1. LLM Command Interface

**FR-1.1: Chat Interface**
- Users can access a chat window within NOVE Platform
- Chat interface available on web, mobile, and desktop
- Message history persists across sessions
- Support for text input (voice input in Phase 3)

**FR-1.2: Natural Language Command Processing**
The system must understand and execute commands in categories:

**Task Operations:**
- "Show my tasks for today"
- "Show all tasks assigned to [employee name]"
- "Create a new task called [task name] for project [project name]"
- "Move task [task name] to [status: TODO/PROGRESS/HOLD/COMPLETED]"
- "Mark task [task name] as completed"
- "Update task [task name] priority to [HIGH/MEDIUM/LOW]"
- "Delete task [task name]"

**Project Operations:**
- "Show all active projects"
- "Create a new project called [project name]"
- "Show project details for [project name]"
- "What's the budget status of project [project name]"
- "List all tasks in project [project name]"

**Time Tracking:**
- "Log 3 hours on task [task name]"
- "Show my time logs for this week"
- "How many hours did I work on [project name]"

**Reporting & Analytics:**
- "Show project progress for all active projects"
- "Which team members are overloaded this week?"
- "Generate a report of completed tasks this month"
- "Show task completion rate by employee"

**User Management:**
- "Show [employee name]'s profile"
- "List all employees in department [department name]"
- "Who is [employee name]'s manager?"

### 2. API Integration Layer

**FR-2.1: LLM Microservice**
- New microservice: `llm-service` running on port 3009
- Integrated into API Gateway routing
- JWT authentication required for all LLM commands
- Rate limiting: 100 requests per user per hour

**FR-2.2: Intent Parsing**
- LLM parses user intent and maps to appropriate API endpoints
- Validates required parameters before API calls
- Handles ambiguous commands with clarification prompts
- Supports context awareness (remembers previous commands in session)

**FR-2.3: API Execution**
- Calls existing NOVE backend APIs (no new API endpoints needed)
- Uses same authentication tokens as UI client
- Respects role-based access control (RBAC)
- Validates responses before returning to user

### 3. Response Formatting

**FR-3.1: Natural Language Responses**
- API responses converted to natural language
- Tables/lists formatted for readability
- Support for rich formatting (bold, bullet points, numbers)
- Error messages explained in plain language

**FR-3.2: Contextual Follow-ups**
- System suggests related actions after each command
- Example: After creating task, suggest "Would you like to assign this task?"

---

## Non-Functional Requirements

### Performance
- **NFR-1**: Command processing time < 3 seconds (95th percentile)
- **NFR-2**: Support 50 concurrent LLM sessions
- **NFR-3**: Chat interface loads in < 1 second

### Security
- **NFR-4**: All LLM commands require valid JWT authentication
- **NFR-5**: LLM cannot bypass role-based access control
- **NFR-6**: Audit log for all LLM-executed operations
- **NFR-7**: Rate limiting to prevent API abuse
- **NFR-8**: Input validation to prevent prompt injection attacks

### Scalability
- **NFR-9**: Architecture supports 500+ employees using LLM interface
- **NFR-10**: LLM service can be scaled independently

### Reliability
- **NFR-11**: Fallback to UI if LLM service unavailable
- **NFR-12**: Graceful error handling for failed API calls
- **NFR-13**: 99% uptime for LLM service

---

## Technical Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                        User Clients                          │
├──────────────────┬──────────────────────────────────────────┤
│   UI Client      │           LLM Client                      │
│ (React/Mobile)   │      (Chat Interface)                     │
└────────┬─────────┴──────────────┬──────────────────────────┘
         │                        │
         │ JWT Token              │ JWT Token + NL Command
         ▼                        ▼
┌─────────────────────────────────────────────────────────────┐
│              API Gateway (Port 3000)                         │
└────────┬───────────────────────────┬────────────────────────┘
         │                           │
         │ Traditional API           │ /api/v1/llm/*
         │                           ▼
         │                  ┌──────────────────────┐
         │                  │   LLM Service        │
         │                  │   (Port 3009)        │
         │                  ├──────────────────────┤
         │                  │ 1. Parse Intent      │
         │                  │ 2. Validate Params   │
         │                  │ 3. Call Backend API  │
         │                  │ 4. Format Response   │
         │                  └──────┬───────────────┘
         │                         │
         │                         │ OpenAI/Claude API
         │                         ▼
         │                  ┌──────────────────────┐
         │                  │   LLM Provider       │
         │                  │  (OpenAI/Anthropic)  │
         │                  └──────────────────────┘
         │                         │
         ▼                         ▼
┌─────────────────────────────────────────────────────────────┐
│              Backend Microservices                           │
├─────────────┬──────────────┬──────────────┬────────────────┤
│Task Service │Project       │User Service  │Analytics       │
│(Port 3004)  │Service       │(Port 3002)   │Service         │
│             │(Port 3003)   │              │(Port 3007)     │
└─────────────┴──────────────┴──────────────┴────────────────┘
         │                         │
         ▼                         ▼
┌─────────────────────────────────────────────────────────────┐
│              PostgreSQL Database                             │
└─────────────────────────────────────────────────────────────┘
```

### New Microservice: LLM Service

**Directory Structure:**
```
ADDCOMP PM TOOL/Nove_Backend/microservices/llm-service/
├── llm-server.js                 # Express server (port 3009)
├── controllers/
│   └── llm-controller.js         # Handle LLM requests
├── services/
│   ├── llm-provider.js           # OpenAI/Claude integration
│   ├── intent-parser.js          # Parse natural language to API calls
│   ├── api-caller.js             # Execute backend API calls
│   └── response-formatter.js     # Format API responses to NL
├── prompts/
│   ├── system-prompts.js         # LLM system instructions
│   └── api-schema.js             # NOVE API documentation for LLM
├── middleware/
│   ├── auth.js                   # JWT validation
│   └── rate-limiter.js           # Rate limiting
└── utils/
    └── validation.js             # Input validation
```

**Key Files:**

**1. System Prompt (prompts/system-prompts.js):**
```javascript
const SYSTEM_PROMPT = `
You are NOVE Platform Assistant, an AI that helps employees manage their daily tasks and projects.

Available APIs:
1. GET /api/v1/task/get-task - Retrieve tasks
   Parameters: assigned_to_uuid, status, from_date, to_date, project_uuid
   
2. POST /api/v1/task/upsert-task - Create/update task
   Body: { task_uuid, task_name, status, priority, assigned_to_uuid, type_uuid }
   
3. GET /api/v1/project/get-projects - Retrieve projects
   Parameters: status, search
   
4. POST /api/v1/project/upsert-project - Create/update project
   Body: { project_uuid, project_name, status, budget, client_name }

When user gives a command:
1. Identify the intent (create/read/update/delete)
2. Map to appropriate API endpoint
3. Extract parameters from command
4. Return JSON: { "api": "endpoint", "method": "GET/POST", "params": {...}, "body": {...} }

If command is ambiguous, ask for clarification.
If required parameters missing, ask user to provide them.
`;
```

**2. LLM Controller (controllers/llm-controller.js):**
```javascript
const OpenAI = require('openai');
const axios = require('axios');

class LLMController {
  async processCommand(req, res) {
    const { command, conversationHistory } = req.body;
    const userToken = req.headers['auth-token'];
    const userId = req.user.userId; // From JWT
    
    try {
      // 1. Parse intent using LLM
      const apiCall = await this.parseIntent(command, conversationHistory, userId);
      
      // 2. Validate API call
      this.validateApiCall(apiCall);
      
      // 3. Execute API call to backend
      const apiResponse = await this.executeApiCall(apiCall, userToken);
      
      // 4. Format response in natural language
      const nlResponse = await this.formatResponse(apiResponse, command);
      
      // 5. Return to user
      res.json({
        success: true,
        response: nlResponse,
        rawData: apiResponse.data // For UI rendering if needed
      });
      
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
  
  async parseIntent(command, history, userId) {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      { role: 'user', content: command }
    ];
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: messages,
      temperature: 0.3 // Lower temperature for consistent API calls
    });
    
    return JSON.parse(completion.choices[0].message.content);
  }
}
```

### Frontend Integration

**New Component: LLM Chat Interface**
```
ADDCOMP PM TOOL/Nove_Frontend/src/views/application/llm-chat/
├── LLMChat.tsx                   # Main chat interface
├── ChatMessage.tsx               # Individual message component
├── ChatInput.tsx                 # Input field with send button
└── styles.css                    # Chat styling
```

**Chat Interface Features:**
- Fixed chat button in bottom-right corner (all pages)
- Expandable chat window
- Message history with timestamps
- Typing indicators
- Error handling with retry option
- Quick action buttons for common commands

---

## LLM Provider Options

### Option 1: OpenAI (Recommended for MVP)
**Pros:**
- Best natural language understanding
- Extensive documentation
- Reliable API
- Function calling feature perfect for this use case

**Cons:**
- Cost: $0.01-0.03 per request
- External dependency
- Data privacy concerns (data sent to OpenAI)

**Cost Estimation:**
- 50 employees × 10 commands/day = 500 commands/day
- 500 × $0.02 = $10/day = $300/month
- Annual cost: ~$3,600

### Option 2: Anthropic Claude
**Pros:**
- Strong reasoning capabilities
- Better at following instructions
- Comparable pricing

**Cons:**
- Similar cost structure
- Less documentation than OpenAI

### Option 3: Open Source (Llama 3, Mistral)
**Pros:**
- No per-request costs
- Data stays on-premise
- Full control

**Cons:**
- Requires GPU infrastructure ($200-500/month)
- Self-hosting complexity
- Lower accuracy than GPT-4

**Recommendation:** Start with OpenAI GPT-4 for MVP, migrate to self-hosted if costs become prohibitive.

---

## Implementation Phases

### Phase 1: Foundation (4 weeks)
**Goals:**
- Set up LLM microservice
- Implement basic command processing
- Support read-only operations

**Deliverables:**
- LLM service running on port 3009
- Basic chat interface in frontend
- Support for 5 commands:
  1. "Show my tasks for today"
  2. "Show all active projects"
  3. "Show project details for [project name]"
  4. "How many hours did I work this week"
  5. "Show [employee name]'s profile"

**Success Criteria:**
- 90% command understanding accuracy
- Response time < 3 seconds
- Zero security vulnerabilities

### Phase 2: Write Operations (3 weeks)
**Goals:**
- Enable task creation/updates via LLM
- Add project management commands
- Implement audit logging

**Deliverables:**
- Create/update/delete tasks via commands
- Create/update projects via commands
- Complete audit trail for LLM operations
- Support for 15+ commands

**Success Criteria:**
- 95% command understanding accuracy
- Zero unauthorized access incidents
- All write operations logged

### Phase 3: Advanced Features (4 weeks)
**Goals:**
- Voice command support
- Multi-turn conversations
- Proactive suggestions
- Mobile app integration

**Deliverables:**
- Voice input on mobile
- Contextual follow-up questions
- Suggested actions based on user patterns
- Full mobile app LLM integration

**Success Criteria:**
- Voice recognition accuracy > 90%
- User satisfaction > 4/5 stars
- 30% of daily operations via LLM

---

## User Stories

### Employee User Stories

**US-1: Quick Task Check**
```
As an employee arriving at office,
I want to ask "What are my tasks for today?"
So that I immediately know my 1-3 daily priorities
```

**US-2: Rapid Task Updates**
```
As a mobile user,
I want to say "Mark task 'Design mockups' as completed"
So that I can update status without navigating the UI
```

**US-3: Time Logging**
```
As an employee finishing a task,
I want to say "Log 2.5 hours on task 'Frontend development'"
So that I can track time without opening forms
```

### Manager User Stories

**US-4: Ad-hoc Reporting**
```
As a project manager,
I want to ask "Show project progress for all active projects"
So that I can get instant status without manual filtering
```

**US-5: Team Workload Check**
```
As a team lead,
I want to ask "Which team members are overloaded this week?"
So that I can rebalance work distribution
```

**US-6: Quick Delegation**
```
As a manager,
I want to say "Assign the new UI task to Vikram"
So that I can delegate without opening the task board
```

---

## Success Metrics

### Adoption Metrics
- **Target:** 40% of users try LLM interface within first month
- **Target:** 20% of daily operations via LLM by end of quarter 1
- **Target:** 50% mobile users prefer LLM over UI

### Performance Metrics
- **Command Success Rate:** > 95%
- **Average Response Time:** < 2 seconds
- **Error Rate:** < 5%
- **Uptime:** > 99%

### Business Metrics
- **Time Saved per Employee:** 15 minutes/day
- **Mobile Engagement:** +30% increase
- **User Satisfaction:** > 4/5 stars
- **Support Tickets:** -20% (easier to use)

### Cost Metrics
- **LLM API Cost per User:** < $2/month
- **Infrastructure Cost:** < $500/month
- **ROI:** Positive within 6 months (time saved vs. costs)

---

## Security Considerations

### Authentication & Authorization
- All LLM commands require valid JWT token
- Same RBAC rules apply as UI (employees can't access admin functions)
- Session management: LLM sessions expire with JWT
- Multi-factor authentication supported

### Data Privacy
- LLM provider receives only command text, not full database
- Sensitive data (passwords, secrets) never sent to LLM
- Conversation history stored in NOVE database, not LLM provider
- Compliance with GDPR (user consent for LLM processing)

### Prompt Injection Prevention
```javascript
// Validate user input before sending to LLM
function sanitizeInput(command) {
  // Remove SQL injection attempts
  // Remove system prompt override attempts
  // Remove attempts to access other users' data
  // Limit command length to 500 characters
}
```

### Audit Logging
```sql
CREATE TABLE llm_audit_log (
  id SERIAL PRIMARY KEY,
  user_uuid VARCHAR NOT NULL,
  command TEXT NOT NULL,
  api_called VARCHAR,
  success BOOLEAN,
  error_message TEXT,
  timestamp TIMESTAMP DEFAULT NOW()
);
```

---

## Risk Analysis

### Technical Risks

**Risk 1: LLM Misinterpretation**
- **Probability:** Medium
- **Impact:** High (wrong data shown/updated)
- **Mitigation:** 
  - Confirmation prompts for write operations
  - "Did you mean...?" clarification for ambiguous commands
  - Undo functionality for last LLM action

**Risk 2: API Cost Overrun**
- **Probability:** High
- **Impact:** Medium (budget impact)
- **Mitigation:**
  - Rate limiting per user
  - Monthly budget alerts
  - Fallback to cheaper models for simple commands
  - Cache common queries

**Risk 3: LLM Service Downtime**
- **Probability:** Low
- **Impact:** Medium (feature unavailable)
- **Mitigation:**
  - Graceful degradation to UI
  - Multiple LLM provider failover
  - Clear error messages

### Business Risks

**Risk 4: Low User Adoption**
- **Probability:** Medium
- **Impact:** High (wasted development effort)
- **Mitigation:**
  - User training sessions
  - In-app tutorial for LLM commands
  - Prominent chat button placement
  - Suggested commands on first use

**Risk 5: Over-reliance on External Provider**
- **Probability:** Medium
- **Impact:** High (vendor lock-in)
- **Mitigation:**
  - Abstract LLM provider interface
  - Support multiple providers (OpenAI, Claude, Llama)
  - Plan migration to self-hosted model

---

## Dependencies

### External Dependencies
- OpenAI API (or alternative LLM provider)
- Additional Node.js packages: `openai`, `@anthropic-ai/sdk`

### Internal Dependencies
- All existing NOVE backend microservices must be stable
- JWT authentication system must be working
- API Gateway routing must support new `/api/v1/llm/*` endpoints

### Infrastructure Dependencies
- Additional 1GB RAM for LLM service
- Network access to LLM provider API
- Database schema for conversation history and audit logs

---

## Open Questions

1. **Voice Input Priority:** Should voice commands be Phase 2 or Phase 3?
2. **Multi-language Support:** Should LLM support languages other than English?
3. **Pricing Model:** Should LLM interface be a premium feature or available to all users?
4. **Context Window:** How many previous messages should LLM remember in a conversation?
5. **Offline Mode:** Should there be a fallback for offline LLM functionality?

---

## Appendix A: Example Conversation Flow

```
User: "Show my tasks for today"

LLM: "You have 3 tasks assigned for today:
1. 📋 Design mockups for homepage - Status: TODO, Priority: HIGH
2. ✅ Review PR #123 - Status: PROGRESS, Priority: MEDIUM  
3. 📝 Update documentation - Status: TODO, Priority: LOW

Would you like to:
- Mark a task as completed
- Update task priorities
- View more details about a specific task?"

User: "Mark the design mockups task as completed"

LLM: "✅ Task 'Design mockups for homepage' has been marked as COMPLETED.

Great work! You now have 2 remaining tasks for today:
- Review PR #123 (IN PROGRESS)
- Update documentation (TODO)

Would you like to log time spent on the mockups task?"

User: "Yes, log 3 hours"

LLM: "✅ Logged 3 hours on task 'Design mockups for homepage'

Total hours logged today: 3 hours
This week so far: 18 hours

Anything else I can help with?"
```

---

## Appendix B: API Endpoint Mapping

| Natural Language Command | API Endpoint | Method | Parameters |
|-------------------------|--------------|--------|------------|
| "Show my tasks for today" | `/api/v1/task/get-task` | GET | `assigned_to_uuid`, `from_date`, `to_date` |
| "Create task called X" | `/api/v1/task/upsert-task` | POST | `{ task_name, status, priority }` |
| "Mark task X as completed" | `/api/v1/task/upsert-task` | POST | `{ task_uuid, status: 'COMPLETED' }` |
| "Show all projects" | `/api/v1/project/get-projects` | GET | `status: 'ACTIVE'` |
| "Log 3 hours on task X" | `/api/v1/task/log-time` | POST | `{ task_uuid, hours: 3 }` |
| "Who is X's manager?" | `/api/v1/user/get-user` | GET | `user_uuid` |

---

## Appendix C: Cost-Benefit Analysis

### Implementation Costs
- Development: 8 weeks × $5,000/week = $40,000
- OpenAI API: $300/month × 12 = $3,600/year
- Infrastructure: $500/month × 12 = $6,000/year
- **Total Year 1:** $49,600

### Expected Benefits (50 employees)
- Time saved: 15 min/day × 50 employees × 250 working days = 3,125 hours/year
- Value of time: 3,125 hours × $50/hour = $156,250/year
- **ROI:** ($156,250 - $49,600) / $49,600 = **215% ROI**

### Break-even Analysis
- Break-even point: Month 4 after launch
- Payback period: 3.8 months

---

## Appendix D: Reference Implementation

**Source:** Tisha Singh's implementation at SalesLink (saleslink.linknite.com)

**Key Learnings:**
1. Dual decorator architecture for authentication (session + JWT)
2. Separate API endpoints for UI client vs. LLM client
3. MCP (Model Context Protocol) server pattern
4. LLM controls platform via real instructions and API exposure
5. Both clients (UI and CLI) interact with same backend APIs
6. Authentication required for both client types

**Recommended Reading:**
- OpenAI Function Calling: https://platform.openai.com/docs/guides/function-calling
- MCP Protocol: https://modelcontextprotocol.io/
- Anthropic Claude API: https://docs.anthropic.com/

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | Oct 23, 2025 | Product Team | Initial PRD based on LLM integration research |

---

## Approval

**Prepared for:** NOVE Platform Product Roadmap  
**Review Status:** Draft - Pending Review  
**Next Steps:** 
1. Review with engineering team for technical feasibility
2. Review with finance for budget approval
3. Prioritize against other Phase 2 features
4. Decide on implementation timeline

**Decision Required:** Should LLM integration be included in Phase 2 roadmap?

---

*End of Document*
