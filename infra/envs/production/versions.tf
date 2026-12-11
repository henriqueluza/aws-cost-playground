terraform {
  required_version = "~> 1.16.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.73"
    }
  }
}

provider "aws" {
  # Região da hospedagem: `local.region` em main.tf (ADR-0002).
  region = local.region

  default_tags {
    tags = {
      project     = "aws-cost-playground"
      environment = "production"
      owner       = "henriqueluza"
      managed-by  = "terraform"
    }
  }
}
