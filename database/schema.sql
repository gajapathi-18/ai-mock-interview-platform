-- AI Mock Interview Platform - MySQL 8 schema
-- OPTIONAL: Spring Boot creates/updates these tables automatically (spring.jpa.hibernate.ddl-auto=update).
-- Use this script if you prefer to create the database manually or want to show the schema in your report.

CREATE DATABASE IF NOT EXISTS ai_mock_interview
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ai_mock_interview;

CREATE TABLE IF NOT EXISTS interview_sessions (
  id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  client_id        VARCHAR(64)  NOT NULL COMMENT 'anonymous browser id (no login)',
  category         VARCHAR(30)  NOT NULL,
  difficulty       VARCHAR(20)  NOT NULL,
  interview_mode   VARCHAR(10)  NOT NULL,
  status           VARCHAR(20)  NOT NULL,
  total_questions  INT          NOT NULL,
  started_at       DATETIME(6)  NOT NULL,
  completed_at     DATETIME(6)  NULL,
  duration_seconds INT          NULL,
  overall_score    INT          NULL,
  INDEX idx_session_client (client_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_questions (
  id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  session_id    BIGINT       NOT NULL,
  order_index   INT          NOT NULL,
  question_text TEXT         NOT NULL,
  topic         VARCHAR(120) NOT NULL,
  created_at    DATETIME(6)  NOT NULL,
  CONSTRAINT uk_question_order UNIQUE (session_id, order_index),
  CONSTRAINT fk_question_session FOREIGN KEY (session_id) REFERENCES interview_sessions (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_answers (
  id                 BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  question_id        BIGINT       NOT NULL UNIQUE,
  answer_text        TEXT         NOT NULL,
  score              INT          NOT NULL COMMENT '0-10',
  technical_score    INT          NOT NULL,
  clarity_score      INT          NOT NULL,
  concept_score      INT          NOT NULL,
  correct_points     TEXT         NULL COMMENT 'JSON array',
  missing_points     TEXT         NULL COMMENT 'JSON array',
  suggestions        TEXT         NULL COMMENT 'JSON array',
  ideal_answer       TEXT         NULL,
  follow_up_question TEXT         NULL,
  verdict            VARCHAR(600) NULL,
  submitted_at       DATETIME(6)  NOT NULL,
  CONSTRAINT fk_answer_question FOREIGN KEY (question_id) REFERENCES interview_questions (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_reports (
  id                 BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  session_id         BIGINT       NOT NULL UNIQUE,
  overall_score      INT          NOT NULL COMMENT '0-100',
  average_score      DOUBLE       NOT NULL COMMENT '0-10',
  level              VARCHAR(40)  NOT NULL,
  technical_score    INT          NOT NULL,
  clarity_score      INT          NOT NULL,
  concept_score      INT          NOT NULL,
  questions_answered INT          NOT NULL,
  summary            TEXT         NULL,
  strong_topics      TEXT         NULL COMMENT 'JSON array',
  weak_topics        TEXT         NULL COMMENT 'JSON array',
  study_topics       TEXT         NULL COMMENT 'JSON array',
  improvement_plan   TEXT         NULL COMMENT 'JSON array',
  created_at         DATETIME(6)  NOT NULL,
  CONSTRAINT fk_report_session FOREIGN KEY (session_id) REFERENCES interview_sessions (id) ON DELETE CASCADE
) ENGINE=InnoDB;
