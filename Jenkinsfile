
pipeline {
    agent any

    options {
        timestamps()
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Validate Project') {
            steps {
                echo 'Validating FinRecon project files...'

                sh '''
                    test -f backend/Dockerfile
                    test -f frontend/Dockerfile
                    test -f docker-compose.yml
                '''

                echo 'Project validation successful!'
            }
        }

        stage('Build Backend Image') {
            steps {
                echo 'Building FinRecon Backend Docker Image...'

                sh '''
                    docker build -t finrecon-backend:${BUILD_NUMBER} ./backend
                '''
            }
        }

        stage('Build Frontend Image') {
            steps {
                echo 'Building FinRecon Frontend Docker Image...'

                sh '''
                    docker build -t finrecon-frontend:${BUILD_NUMBER} ./frontend
                '''
            }
        }
    }

    post {
        success {
            echo 'FinRecon CI Pipeline completed successfully!'
        }

        failure {
            echo 'FinRecon CI Pipeline failed. Check the console output.'
        }
    }
}
