package models

import "time"

type User struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Role      string    `json:"role"`
	IsActive  bool      `json:"isActive"`
	CreatedAt time.Time `json:"createdAt"`
}

type RubricResult struct {
	CriteriaID string `json:"criteriaId"`
	Title      string `json:"title"`
	TopicTag   string `json:"topicTag,omitempty"`
	Passed     bool   `json:"passed"`
	Score      int    `json:"score"`
	MaxScore   int    `json:"maxScore"`
	Feedback   string `json:"feedback"`
}

type RuntimeOutput struct {
	Stdout       string           `json:"stdout,omitempty"`
	Stderr       string           `json:"stderr,omitempty"`
	Columns      []string         `json:"columns,omitempty"`
	Rows         [][]any          `json:"rows,omitempty"`
	AffectedRows int64            `json:"affectedRows,omitempty"`
	HTTPResponse *HTTPRunResponse `json:"httpResponse,omitempty"`
	TraceCount   int              `json:"traceCount,omitempty"`
}

type HTTPRunResponse struct {
	Status     int               `json:"status"`
	Headers    map[string]string `json:"headers"`
	Body       any               `json:"body"`
	RawBody    string            `json:"rawBody,omitempty"`
	DurationMs int64             `json:"durationMs"`
}

type EvaluationJob struct {
	SubmissionID  string            `json:"submissionId"`
	UserID        string            `json:"userId"`
	ChallengeID   string            `json:"challengeId"`
	CourseSlug    string            `json:"courseSlug"`
	ModuleSlug    string            `json:"moduleSlug"`
	ChallengeSlug string            `json:"challengeSlug"`
	EvaluatorType string            `json:"evaluatorType"`
	Mode          string            `json:"mode"`
	Files         map[string]string `json:"files"`
	EditableFiles []string          `json:"editableFiles"`
	GraderConfig  map[string]any    `json:"graderConfig"`
}

type EvaluationResult struct {
	SubmissionID    string         `json:"submissionId"`
	Status          string         `json:"status"`
	Score           int            `json:"score"`
	MaxScore        int            `json:"maxScore"`
	ExecutionTimeMs int            `json:"executionTimeMs"`
	RubricResults   []RubricResult `json:"rubricResults"`
	RuntimeOutput   RuntimeOutput  `json:"runtimeOutput"`
}

type Submission struct {
	ID              string            `json:"id"`
	UserID          string            `json:"userId"`
	ChallengeID     string            `json:"challengeId"`
	EvaluatorType   string            `json:"evaluatorType"`
	SubmittedFiles  map[string]string `json:"submittedFiles"`
	Status          string            `json:"status"`
	Score           int               `json:"score"`
	MaxScore        int               `json:"maxScore"`
	RubricResults   []RubricResult    `json:"rubricResults"`
	RuntimeOutput   RuntimeOutput     `json:"runtimeOutput"`
	ExecutionTimeMs int               `json:"executionTimeMs"`
	CreatedAt       time.Time         `json:"createdAt"`
}
