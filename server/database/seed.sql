-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: civifix_ai
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` (`id`, `role_name`) VALUES (2,'admin'),(1,'citizen'),(3,'officer');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
INSERT INTO `departments` (`id`, `name`, `contact_email`, `contact_phone`, `active`, `created_at`) VALUES (1,'Road Maintenance',NULL,NULL,1,'2026-12-02 14:10:01'),(2,'Sanitation',NULL,NULL,1,'2026-12-02 14:10:01'),(3,'Water Supply',NULL,NULL,1,'2026-12-02 14:10:01'),(4,'Electrical',NULL,NULL,1,'2026-12-02 14:10:01'),(5,'Drainage',NULL,NULL,1,'2026-12-02 14:10:01'),(6,'General Civic Services',NULL,NULL,1,'2026-12-02 14:10:01');
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `complaint_categories`
--

LOCK TABLES `complaint_categories` WRITE;
/*!40000 ALTER TABLE `complaint_categories` DISABLE KEYS */;
INSERT INTO `complaint_categories` (`id`, `name`, `department_id`, `active`) VALUES (1,'Pothole',1,1),(2,'Garbage',2,1),(3,'Water leakage',3,1),(4,'Streetlight',4,1),(5,'Waterlogging',5,1),(6,'Infrastructure',1,1),(7,'Other',6,1);
/*!40000 ALTER TABLE `complaint_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `wards`
--

LOCK TABLES `wards` WRITE;
/*!40000 ALTER TABLE `wards` DISABLE KEYS */;
INSERT INTO `wards` (`id`, `ward_name`, `ward_code`, `city`, `active`, `created_at`) VALUES (1,'Wakad','DEMO-W01','Pimpri-Chinchwad',1,'2026-12-02 14:44:12'),(2,'Hinjawadi','DEMO-W02','Pune Region',1,'2026-12-02 14:44:12'),(3,'Pimpri','DEMO-W03','Pimpri-Chinchwad',1,'2026-12-02 14:44:12'),(4,'Chinchwad','DEMO-W04','Pimpri-Chinchwad',1,'2026-12-02 14:44:12'),(5,'Ravet','DEMO-W05','Pimpri-Chinchwad',1,'2026-12-02 14:44:12'),(6,'Nigdi','DEMO-W06','Pimpri-Chinchwad',1,'2026-12-02 14:44:12'),(7,'Bhosari','DEMO-W07','Pimpri-Chinchwad',1,'2026-12-02 14:44:12');
/*!40000 ALTER TABLE `wards` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-02 22:29:33
