# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Product Marketing course repository** from Yandex Practicum (YaPraktikum) focused on learning Product Marketing Manager skills. The repository contains educational materials, practical assignments, and course-related documentation in Russian.

## Repository Structure

The main content is organized under the `Product Marketing/` directory:

```
Product Marketing/
├── Спринт 1/                    # Sprint 1 materials
│   ├── CoursePaper/             # Course paper assignments
│   │   ├── Практическая работа/ # Practical work assignments
│   │   └── Prompts for Tasks.md # Prompts used for tasks
│   └── Тема X.X *.md            # Topic materials (numbered lessons)
├── tasks.md                     # Task tracking and study schedule
├── Hacks.md                     # Tips and tricks
└── Perplexity-MCP-Setup-README.md
```

## Key Educational Components

### Sprint 1 Focus Areas
The first sprint covers foundational Product Marketing research skills:

1. **Market Analysis** - Learning to analyze market capacity (TAM/SAM/SOM), market volume, and market share
2. **Competitor Analysis** - Identifying and profiling key competitors, creating competitive maps
3. **Trend Analysis** - PEST analysis (Political, Economic, Social, Technological factors)
4. **Research Methods** - Surveys, focus groups, mystery shopping, JTBD framework
5. **Deep Interviews** - Conducting and analyzing customer interviews

### Practical Assignment Structure

The course includes a real-world case study for MishkaEats (fictional food delivery startup):
- **Assignment 1**: Market and competitor analysis
- **Assignment 2**: Mystery shopper technical specification
- **Assignment 3**: Interview guide creation
- **Assignment 4**: Conducting deep interviews (video recorded)
- **Assignment 5**: Interview results analysis

Interview transcripts with 5 different personas are provided in the practical work file.

## Study Schedule

Recommended 3-week sprint timeline:
- **Week 1**: Read all materials, start market analysis assignment
- **Week 2**: Create interview plan, conduct interviews, submit to reviewer
- **Week 3**: Receive feedback and make corrections

## Working with This Repository

This is a **learning repository**, not a code project. There are:
- No build commands or test runners
- No package managers or dependencies
- No source code to compile

The repository serves as organized storage for:
- Educational materials in Markdown format
- Study progress tracking
- Assignment templates and submissions
- Research and interview documentation

## Important Context

- All materials are in **Russian language**
- The course is from **Yandex Practicum** educational platform
- Students work in groups for interview assignments
- Work is submitted via Google Docs with reviewer comments
- The course teaches practical Product Marketing Manager skills through case studies

## File Naming Conventions

- Topic files: `Тема X.X [Topic Name].md` (numbered by topic and subtopic)
- Assignments: `Задание X — [Assignment Name].md`
- Summary files: `Summary - [Source].md`
- Supporting materials: `Приложение X.X - [Name].md`

## Custom Slash Commands

### `/cognitive-interview`
**Purpose**: Conducts a professional deep interview (глубинное интервью) about food delivery services following the structured interview guide from Assignment 3.

**What it does**:
- Acts as an experienced UX researcher/moderator
- Follows the 3-part interview structure (Introduction → Content Blocks → Conclusion)
- Asks clarifying questions and probes deeper into responses
- Maintains neutrality and active listening principles
- Adapts questions based on user responses
- Saves interview transcript and generates insights

**Interview Structure**:
1. **Introduction (8-10 min)** - Building rapport, explaining rules, getting to know respondent
2. **Content Blocks (25-30 min)**:
   - Block 1: Service usage experience
   - Block 2: Needs and motivations
   - Block 3: What works well (satisfaction)
   - Block 4: Problems and frustrations (pain points)
3. **Conclusion (5-7 min)** - Summary questions and thanks

**Key Features**:
- Uses open-ended questions ("что", "как" starters)
- Probes for specific examples and stories
- Avoids leading questions and maintains neutrality
- Handles sensitive topics appropriately
- Provides summary insights at the end
- Offers to save full transcript for analysis

**Usage**: Simply run `/cognitive-interview` to begin a practice interview session for Assignment 4 preparation.
