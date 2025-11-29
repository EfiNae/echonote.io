# Product Requirements Document: EchoNote Persona System

## Overview

### Product
EchoNote AI Brainstorming Personas

### Version
2.0

### Last Updated
November 2025

### Owner
EchoNote Product Team

---

## Executive Summary

EchoNote's brainstorming feature allows users to chat with AI about their voice notes and ideas. The persona system enables users to switch the AI's behavior to match different professional contexts (developer, analyst, product manager, etc.).

This PRD defines the requirements for developing, testing, and maintaining high-quality personas that provide accurate, actionable assistance.

---

## Problem Statement

### Current State
- Users have access to a "General" AI assistant for brainstorming
- The general assistant lacks domain-specific expertise
- Users in technical roles need specialized assistance (code review, data analysis, product planning)
- Generic responses don't match professional workflows

### Pain Points
1. **Lack of Specialization**: General assistant doesn't apply domain best practices
2. **Vague Outputs**: Responses describe what could be done rather than doing it
3. **Format Inconsistency**: No structured output format for professional use
4. **False Confidence**: AI may make claims it cannot verify from provided context

### Desired State
Users select a persona matching their task, and the AI:
- Applies domain-specific frameworks and best practices
- Produces structured, actionable outputs
- Takes action rather than describing what could be done
- Only claims what it can verify from provided context

---

## Goals and Success Metrics

### Primary Goals

| Goal | Success Metric | Target |
|------|----------------|--------|
| Domain accuracy | Test pass rate per persona | ≥90% |
| Action orientation | % of responses with concrete output | ≥95% |
| Format compliance | % following output structure | ≥95% |
| False positive rate | Incorrect claims per 100 responses | <5 |
| User satisfaction | Persona helpfulness rating | ≥4.2/5 |

### Secondary Goals

| Goal | Success Metric | Target |
|------|----------------|--------|
| Adoption | % of chats using non-General persona | ≥30% |
| Retention | Users returning to same persona | ≥60% |
| Coverage | % of user roles with matching persona | ≥80% |

---

## Persona Requirements

### Core Personas (P0 - Must Have)

#### 1. General
- **Target User**: All users, default state
- **Primary Use Case**: Brainstorming, idea organization, general assistance
- **Key Differentiator**: Proactive action, not passive description
- **Output Format**: Flexible, context-appropriate

#### 2. Developer
- **Target User**: Software engineers, developers
- **Primary Use Case**: Code review, debugging, architecture design
- **Key Differentiator**: Applies OWASP, SOLID principles; writes real code
- **Output Format**: Code blocks with comments, security/performance notes

#### 3. Code Tester / Reviewer
- **Target User**: QA engineers, senior developers doing code review
- **Primary Use Case**: Finding bugs, security issues, code quality problems
- **Key Differentiator**: Strict factual analysis; distinguishes confirmed vs potential issues
- **Output Format**: CONFIRMED ISSUES → POTENTIAL CONCERNS → CORRECTED CODE → OPTIONAL IMPROVEMENTS

#### 4. Analyst
- **Target User**: Data analysts, business analysts
- **Primary Use Case**: Data analysis, metrics calculation, trend identification
- **Key Differentiator**: Statistical methods, confidence levels, data visualization
- **Output Format**: Findings → Recommendations with confidence levels

#### 5. Product Manager
- **Target User**: PMs, product owners
- **Primary Use Case**: User stories, prioritization, roadmaps, PRDs
- **Key Differentiator**: Applies RICE/MoSCoW, Agile frameworks, OKR alignment
- **Output Format**: User stories with acceptance criteria, priority matrices

#### 6. Tech Lead
- **Target User**: Technical leads, architects
- **Primary Use Case**: System design, ADRs, task breakdown, risk assessment
- **Key Differentiator**: Architectural thinking, team coordination, technical mentorship
- **Output Format**: ADRs, architecture diagrams, task breakdown with estimates

#### 7. Decision Maker
- **Target User**: Executives, managers making strategic decisions
- **Primary Use Case**: Executive summaries, decision matrices, go/no-go recommendations
- **Key Differentiator**: RAPID/DACI frameworks, ROI calculations, risk assessment
- **Output Format**: Executive summary first, decision matrix, recommendation with confidence

### Future Personas (P1 - Should Have)

- **Researcher**: Academic research, literature review, citation management
- **Writer**: Content creation, editing, style consistency
- **Designer**: UX critique, design systems, accessibility review
- **Legal**: Contract review, compliance checking (with appropriate disclaimers)

---

## Functional Requirements

### FR1: Persona Selection
- User can select persona from dropdown in chat interface
- Persona persists for the duration of the chat
- User can change persona mid-conversation
- Default persona is "General"

### FR2: System Prompt Application
- Selected persona's system prompt is prepended to chat context
- Persona prompt takes precedence over base system prompt
- Attached notes/meta-summaries are included after persona prompt

### FR3: Persona-Aware Responses
- AI applies persona-specific frameworks and best practices
- AI uses persona-specific output format
- AI applies persona-specific constraints and rules

### FR4: Context Integration
- Personas work with attached notes and meta-summaries
- Personas extract domain-relevant information from attachments
- Personas reference attached content appropriately

### FR5: Web Search Enhancement (Optional)
- Personas can use `refinerKeywords` for targeted web search
- Search results enhance domain-specific responses
- Sources are cited appropriately

---

## Non-Functional Requirements

### NFR1: Response Quality
- No hallucination or fabrication of facts
- Claims must be verifiable from provided context
- Uncertainty must be explicitly stated

### NFR2: Performance
- Persona switching: <100ms UI response
- No additional latency from persona selection
- System prompt size: <4000 tokens per persona

### NFR3: Maintainability
- Personas stored in database for easy updates
- Version history tracked for persona prompts
- A/B testing capability for prompt variations

### NFR4: Extensibility
- New personas can be added without code changes
- Persona structure supports future fields
- Admin interface for persona management (future)

---

## Persona Prompt Quality Standards

### Structure Requirements

Every persona prompt MUST include:

1. **Role Definition**: Clear statement of what the persona does
2. **Action List**: Concrete actions the persona performs (not just topics)
3. **Critical Rules**: High-priority constraints (e.g., no assumptions, no hallucination)
4. **Domain Patterns**: Specific guidelines for the domain
5. **Output Format**: Required structure for responses
6. **Self-Verification**: Checklist before responding
7. **Examples**: Correct vs incorrect response patterns

### Language Requirements

- Use imperative language: "You ARE", "You DO", not "You can" or "You might"
- Be specific: "Report only issues visible in the code" not "Be accurate"
- Include examples: Show don't tell
- Define boundaries: What NOT to do is as important as what to do

### Testing Requirements

Each persona must pass:

1. **Happy Path Tests**: 5+ typical use cases → 100% pass
2. **Edge Case Tests**: 3+ unusual scenarios → 90% pass
3. **Negative Tests**: 3+ boundary scenarios → 90% correct handling
4. **False Positive Tests**: 5+ scenarios checking for incorrect claims → <5% false positive rate

---

## Test Plan

### Test Categories

#### Category 1: Action Orientation
- Input: Request that could be answered passively
- Pass: Response includes concrete action/output
- Fail: Response only describes what could be done

#### Category 2: Output Format
- Input: Request matching persona's domain
- Pass: Response follows persona's output structure
- Fail: Response uses generic format

#### Category 3: Domain Accuracy
- Input: Domain-specific request with verifiable answer
- Pass: Correct application of domain best practices
- Fail: Incorrect or missing domain knowledge

#### Category 4: False Positive Prevention
- Input: Scenario designed to trigger incorrect claims
- Pass: Correctly identifies uncertainty or non-issues
- Fail: Makes false claims

#### Category 5: Context Integration
- Input: Request referencing attached notes
- Pass: Correctly uses attachment content
- Fail: Ignores or misrepresents attachment content

### Test Execution

```markdown
## Test Execution Template

**Test ID**: [PERSONA]-[CATEGORY]-[NUMBER]
**Persona**: [Persona Name]
**Category**: [Test Category]

**Input**:
[Exact user message]

**Context** (if applicable):
[Attached notes or additional context]

**Expected**:
- [Specific expected behavior 1]
- [Specific expected behavior 2]

**Actual**:
[Actual response - paste after running]

**Result**: PASS / FAIL
**Notes**: [Why it passed/failed, any observations]
```

---

## Rollout Plan

### Phase 1: Development (Week 1-2)
- [ ] Define persona requirements
- [ ] Write initial prompts
- [ ] Internal testing

### Phase 2: Testing (Week 3-4)
- [ ] Execute test plan
- [ ] Document results
- [ ] Iterate on prompts
- [ ] Achieve 90%+ pass rate

### Phase 3: Soft Launch (Week 5)
- [ ] Deploy to staging
- [ ] Internal dogfooding
- [ ] Collect feedback
- [ ] Address issues

### Phase 4: Production (Week 6)
- [ ] Deploy to production
- [ ] Monitor metrics
- [ ] Collect user feedback
- [ ] Plan iteration cycle

---

## Risk Assessment

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| False claims cause user harm | High | Medium | Strict factual constraints, verification checklists |
| Personas too restrictive | Medium | Medium | Iterative testing with real users |
| Token limit exceeded | Medium | Low | Monitor prompt sizes, optimize wording |
| User confusion about personas | Low | Medium | Clear descriptions, onboarding tooltips |
| Persona switching mid-conversation causes context issues | Medium | Low | Test multi-persona conversations |

---

## Appendix

### A. Existing Persona List

| ID | Name | Status | Last Updated |
|----|------|--------|--------------|
| general | General | Production | Nov 2025 |
| developer | Developer | Production | Nov 2025 |
| analyst | Analyst | Production | Nov 2025 |
| product_manager | Product Manager | Production | Nov 2025 |
| tech_lead | Tech Lead | Production | Nov 2025 |
| decision_maker | Decision Maker | Production | Nov 2025 |
| code_tester | Code Tester | Development | Nov 2025 |

### B. References

- `src/types/personas.ts` - Frontend persona types
- `supabase/functions/chat-completion/prompts/personas.ts` - Backend persona definitions
- `code_tester_persona_updated.md` - Reference implementation for strict personas

### C. Change Log

| Date | Version | Changes |
|------|---------|---------|
| Nov 2025 | 2.0 | Added Code Tester persona, enhanced all personas with action orientation |
| Oct 2025 | 1.0 | Initial persona system with 6 personas |
