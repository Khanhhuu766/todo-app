CREATE DATABASE TodoAppDB;
GO

USE TodoAppDB;
GO

CREATE TABLE Todos (
    id INT IDENTITY(1,1) PRIMARY KEY,
    title NVARCHAR(255) NOT NULL,
    deadline DATETIME2 NULL,
    completed BIT NOT NULL DEFAULT 0
);
GO

