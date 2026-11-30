package com.mockinterview.repository;

import com.mockinterview.dto.CategoryStat;
import com.mockinterview.model.InterviewSession;
import com.mockinterview.model.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InterviewSessionRepository extends JpaRepository<InterviewSession, Long> {

    Optional<InterviewSession> findByIdAndClientId(Long id, String clientId);

    List<InterviewSession> findByClientIdOrderByStartedAtDesc(String clientId);

    List<InterviewSession> findTop5ByClientIdOrderByStartedAtDesc(String clientId);

    List<InterviewSession> findByClientIdAndStatusOrderByCompletedAtDesc(String clientId, SessionStatus status);

    @Query("select new com.mockinterview.dto.CategoryStat(s.category, avg(s.overallScore), count(s)) "
            + "from InterviewSession s where s.clientId = :clientId and s.status = :status group by s.category")
    List<CategoryStat> categoryStats(@Param("clientId") String clientId, @Param("status") SessionStatus status);
}
