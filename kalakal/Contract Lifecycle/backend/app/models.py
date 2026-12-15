from sqlalchemy import Column, String, Date, Float, Boolean, Text, Integer, DateTime
from sqlalchemy.sql import func
from app.database import Base

class Contract(Base):
    __tablename__ = "contracts"
    
    id = Column(String, primary_key=True)
    filename = Column(String, nullable=False)
    
    contracting_party = Column(String, nullable=True)
    counterparty = Column(String, nullable=True)
    effective_date = Column(Date, nullable=True)
    expiration_date = Column(Date, nullable=True)
    renewal_notice_days = Column(Integer, default=30)
    auto_renew = Column(Boolean, nullable=False)
    contract_value = Column(Float, nullable=True)
    summary = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())