from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.db.models import Sum
from django.utils import timezone
from datetime import timedelta
from .models import Barangay, Household, Collection


def login_view(request):
    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return redirect('dashboard')
        else:
            messages.error(request, 'Invalid username or password')
    return render (request,'core/login.html')

def logout_view(request):
    logout(request)
    return redirect('login')

@login_required
def dashboard(request):
    collections = Collection.objects.all()
    
    total_kg = collections.aggregate(Sum('weight_kg'))['weight_kg__sum'] or 0
    # co2_saved = total_kg * 0.5
    total_collections = collections.count()
    active_households = Household.objects.filter(collections__date__gte=timezone.now() - timedelta(days=30)).distinct().count()
    
    top_recyclers = Household.objects.annotate(
        total_weight=Sum('collections__weight_kg')
    ).order_by('-total_weight')[:5]
    
    waste_breakdown = {}
    for waste_type, label in Collection.WASTE_TYPES:
        total = collections.filter(waste_type=waste_type).aggregate(Sum('weight_kg'))['weight_kg__sum'] or 0
        waste_breakdown[label]=total
        
    context = {
            'total_kg': total_kg,
            # 'co2_saved': co2_saved,
            'total_collections': total_collections,
            'active_households': active_households,
            'top_recyclers': top_recyclers,
            'waste_breakdown': waste_breakdown
        }
    return render(request, 'core/dashboard.html', context)