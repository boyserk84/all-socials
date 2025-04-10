-- Create Users table
CREATE TABLE Users (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    timezone VARCHAR(50) NOT NULL,
    created_at DATETIME DEFAULT GETUTCDATE(),
    updated_at DATETIME DEFAULT GETUTCDATE()
);

-- Create Platforms table
CREATE TABLE Platforms (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name VARCHAR(50) NOT NULL
);

-- Create SocialMediaAccounts table
CREATE TABLE SocialMediaAccounts (
    id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL,
    platform_id INT NOT NULL,
    username VARCHAR(255) NOT NULL,
    access_token TEXT,
    refresh_token TEXT,
    token_expiry DATETIME,
    created_at DATETIME DEFAULT GETUTCDATE(),
    updated_at DATETIME DEFAULT GETUTCDATE(),
    FOREIGN KEY (user_id) REFERENCES Users(id),
    FOREIGN KEY (platform_id) REFERENCES Platforms(id)
);

-- Create ScheduledPosts table
CREATE TABLE ScheduledPosts (
    id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL,
    content TEXT NOT NULL,
    scheduled_time_utc DATETIME NOT NULL,
    scheduled_time_local DATETIME,
    status VARCHAR(50) NOT NULL DEFAULT 'scheduled',
    created_at DATETIME DEFAULT GETUTCDATE(),
    updated_at DATETIME DEFAULT GETUTCDATE(),
    FOREIGN KEY (user_id) REFERENCES Users(id),
    CONSTRAINT CK_Status CHECK (status IN ('scheduled', 'posted', 'failed'))
);

-- Create Media table
CREATE TABLE Media (
    id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size INT NOT NULL,
    created_at DATETIME DEFAULT GETUTCDATE(),
    updated_at DATETIME DEFAULT GETUTCDATE(),
    FOREIGN KEY (user_id) REFERENCES Users(id),
    CONSTRAINT CK_FileType CHECK (file_type IN ('image', 'video'))
);

-- Create PostMedia table
CREATE TABLE PostMedia (
    id INT IDENTITY(1,1) PRIMARY KEY,
    post_id INT NOT NULL,
    media_id INT NOT NULL,
    FOREIGN KEY (post_id) REFERENCES ScheduledPosts(id),
    FOREIGN KEY (media_id) REFERENCES Media(id)
);

-- Create PostPlatformStatuses table
CREATE TABLE PostPlatformStatuses (
    id INT IDENTITY(1,1) PRIMARY KEY,
    post_id INT NOT NULL,
    platform_id INT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'scheduled',
    error_message TEXT,
    created_at DATETIME DEFAULT GETUTCDATE(),
    updated_at DATETIME DEFAULT GETUTCDATE(),
    FOREIGN KEY (post_id) REFERENCES ScheduledPosts(id),
    FOREIGN KEY (platform_id) REFERENCES Platforms(id),
    CONSTRAINT CK_PlatformStatus CHECK (status IN ('scheduled', 'posted', 'failed'))
);

-- Insert initial platform data
INSERT INTO Platforms (name) VALUES 
('Twitter'),
('Bluesky');

-- Insert sample user data for testing
INSERT INTO Users (name, email, timezone) VALUES 
('Test User', 'test@example.com', 'America/New_York');

-- Create indexes for better query performance
CREATE INDEX IX_ScheduledPosts_Time ON ScheduledPosts(scheduled_time_utc);
CREATE INDEX IX_SocialMediaAccounts_User ON SocialMediaAccounts(user_id);
CREATE INDEX IX_PostPlatformStatuses_Post ON PostPlatformStatuses(post_id);
