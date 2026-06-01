import pytest
from app.services.risk_service import RiskService
from app.schemas.risk import RiskEvaluateRequest, SymptomsInput
from unittest.mock import AsyncMock

@pytest.mark.asyncio
async def test_risk_engine_rule_based_red():
    risk_service = RiskService()
    
    # Trigger Red Alert based on rules (bleeding [4] + severe headache [3] + swelling [1] = 8)
    payload = RiskEvaluateRequest(
        symptoms=SymptomsInput(bleeding=True, headache=True, vision_blur=True, swelling=True),
        ppg_status="Normal",
        pallor_status="Normal"
    )
    
    response = await risk_service.evaluate_risk(payload)
    assert response.level == "red"
    assert response.risk_score >= 7

@pytest.mark.asyncio
async def test_risk_engine_ai_fallback():
    # Mocking Cencori to fail to force fallback
    from app.services.cencori_service import cencori_service
    cencori_service.chat = AsyncMock(return_value=None)
    
    risk_service = RiskService()
    payload = RiskEvaluateRequest(
        symptoms=SymptomsInput(bleeding=False),
        ppg_status="Normal",
        pallor_status="Normal"
    )
    
    response = await risk_service.evaluate_risk(payload)
    assert response.level == "green"
    assert "rule-based engine" in response.confidence_note
