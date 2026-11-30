package com.mockinterview.repository;

import com.mockinterview.dto.TopicStat;
import com.mockinterview.model.InterviewAnswer;
import com.mockinterview.model.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface InterviewAnswerRepository extends JpaRepository<InterviewAnswer, Long> {

    @Query("select new com.mockinterview.dto.TopicStat(q.topic, avg(a.score), count(a)) "
            + "from InterviewAnswer a join a.question q join q.session s "
            + "where s.clientId = :clientId and s.status = :status group by q.topic")
    List<TopicStat> topicStats(@Param("clientId") String clientId, @Param("status") SessionStatus status);

    @Query("select count(a) from InterviewAnswer a join a.question q join q.session s "
            + "where s.clientId = :clientId and s.status = :status")
    long countAnswers(@Param("clientId") String clientId, @Param("status") SessionStatus status);
}
