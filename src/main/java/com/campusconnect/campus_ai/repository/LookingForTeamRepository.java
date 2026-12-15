package com.campusconnect.campus_ai.repository;

import com.campusconnect.campus_ai.entity.LookingForTeam;
import com.campusconnect.campus_ai.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LookingForTeamRepository extends JpaRepository<LookingForTeam, Long> {

    List<LookingForTeam> findByStudentOrderByCreatedAtDesc(Student student);

    List<LookingForTeam> findByStatusOrderByCreatedAtDesc(String status);

    @Query("SELECT l FROM LookingForTeam l WHERE l.status = :status ORDER BY l.createdAt DESC")
    List<LookingForTeam> findByStatus(@Param("status") String status);

    @Query("SELECT l FROM LookingForTeam l WHERE l.event.id = :eventId AND l.status = 'OPEN' ORDER BY l.createdAt DESC")
    List<LookingForTeam> findOpenByEventId(@Param("eventId") Long eventId);

    @Query("SELECT l FROM LookingForTeam l WHERE l.eventName ILIKE %:query% OR l.requirement ILIKE %:query% OR l.skills ILIKE %:query% ORDER BY l.createdAt DESC")
    List<LookingForTeam> search(@Param("query") String query);

    Optional<LookingForTeam> findByIdAndStudent(Long id, Student student);

    boolean existsByTeamCode(String teamCode);
}